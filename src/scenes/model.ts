// What the visitor plays with after the journey, in nanometres, along y: a double helix whose strands can be pulled apart and
// that goes on as a helix while the thread grows, and the long plain thread that winds up into beads. The full nucleus around it
// is the one of the journey.
import {
  BufferGeometry, CylinderGeometry, DynamicDrawUsage, Float32BufferAttribute, Group, InstancedMesh, Matrix4, Mesh, Quaternion, Vector3, type BufferAttribute,
} from 'three'
import { next, REPEAT_BP, RISE_NM, STEP } from '../dna.ts'
import { matte } from '../look.ts'
import { LOOSE_BP, pieceAt, placeAt, smooth, threadAt, unit, type Thread } from '../pack.ts'
import { HELIX, NM } from '../sizes.ts'
import { HELIX_PAIRS, middleOf, moved } from '../structures.ts'
import { between, many, PHONE } from './kit.ts'
import { DNA, histoneShapes, plate, STRAND, STRANDS } from './chromatin.ts'

const Y = new Vector3(0, 1, 0)

/** A tube with round ends whose line changes while it is shown. */
class Tube {
  readonly geometry = new BufferGeometry()
  private readonly rings: number
  private readonly sides: number
  constructor(rings: number, sides: number) {
    this.rings = rings
    this.sides = sides
    const all = rings + 2 * CAP.length
    for (const name of ['position', 'normal']) {
      const attribute = new Float32BufferAttribute(new Float32Array(all * sides * 3), 3)
      attribute.setUsage(DynamicDrawUsage)
      this.geometry.setAttribute(name, attribute)
    }
    const index: number[] = []
    for (let ring = 1; ring < all; ring++)
      for (let s = 0; s < sides; s++) {
        const [b, d] = [ring * sides + s, ring * sides + ((s + 1) % sides)]
        index.push(b - sides, d - sides, b, d - sides, d, b)
      }
    this.geometry.setIndex(index)
  }
  /** `ring` gives the middle of ring i and the direction of the line there: `turn` takes y to it. */
  write(radius: number, ring: (i: number, at: Vector3, turn: Quaternion) => void) {
    const position = this.geometry.getAttribute('position') as BufferAttribute
    const normal = this.geometry.getAttribute('normal') as BufferAttribute
    const [at, turn, n] = [new Vector3(), new Quaternion(), new Vector3()]
    let v = 0
    const circle = (around: number, ahead: number) => {
      for (let s = 0; s < this.sides; s++, v++) {
        const a = (-s / this.sides) * 2 * Math.PI
        n.set(Math.cos(a) * around, ahead, Math.sin(a) * around).applyQuaternion(turn)
        position.setXYZ(v, at.x + n.x * radius, at.y + n.y * radius, at.z + n.z * radius)
        // Along the line the tube has no slope: only its round ends look ahead or back.
        normal.setXYZ(v, n.x, n.y, n.z)
      }
    }
    ring(0, at, turn)
    for (const a of CAP) circle(Math.cos(a), -Math.sin(a))
    for (let i = 0; i < this.rings; i++) {
      ring(i, at, turn)
      circle(1, 0)
    }
    for (const a of [...CAP].reverse()) circle(Math.cos(a), Math.sin(a))
    position.needsUpdate = normal.needsUpdate = true
  }
}
/** The rings of a round end, as angles from its tip to the tube. */
const CAP = [Math.PI / 2, Math.PI / 3, Math.PI / 6]

// ---- The double helix with its strands and bases.

/** How far each strand can be pulled to its side, in nanometres. */
export const PULL = 2.3

/**
 * Copies of 1BNA in a row. The three in the middle are the loose thread that the visitor can pull apart. The others come into
 * the picture when the slider starts, so the thread stays a double helix until it is too small to tell its strands apart.
 */
const COPIES = PHONE ? 13 : 21
const DETAILED_BP = COPIES * 12
/** The first base pair of the loose thread, and the middle of all of them. */
const FIRST = (DETAILED_BP - LOOSE_BP) / 2
const CENTRE = (DETAILED_BP - 1) / 2

/** All base pairs upright along y, around their middle, and what moves one copy to the next. */
const { pairs: loosePairs, toNext } = (() => {
  const all = Array.from({ length: DETAILED_BP }, (_, i) => {
    const by = new Matrix4()
    for (let c = 0; c < Math.floor(i / 12); c++) by.multiply(next)
    return moved(HELIX_PAIRS[i % 12], by)
  })
  const x = new Vector3(1, 0, 0).projectOnPlane(STEP.axis).normalize()
  const upright = new Matrix4().makeBasis(x, STEP.axis, x.clone().cross(STEP.axis)).transpose()
  upright.multiply(new Matrix4().makeTranslation(STEP.at.clone().negate()))
  const heights = all.map((p) => middleOf(p).applyMatrix4(upright).y)
  const middle = heights.reduce((s, h) => s + h, 0) / DETAILED_BP
  const place = new Matrix4().makeTranslation(0, -middle, 0).multiply(upright)
  return { pairs: all.map((p) => moved(p, place)), toNext: place.clone().multiply(next).multiply(place.clone().invert()) }
})()

/** Where the strand is at a base pair: its phosphorus, or the place between the two oxygens where the file has none. */
function phosphorus(i: number, s: 0 | 1): Vector3 {
  const { atoms } = loosePairs[i][s]
  const own = atoms.get('P')
  if (own) return own
  const end = atoms.get("O5'")!
  const before = loosePairs[s ? i + 1 : i - 1]?.[s].atoms.get("O3'")
  return before ? before.clone().lerp(end, 0.5) : end
}

/**
 * How every base pair moves when the strands of the loose thread are pulled apart from the top, 0 to 1. The helix has to unwind
 * for that: the ends that are held stay to the left and the right, and the part that is still closed turns.
 */
function openedAt(open: number): Matrix4[][] {
  const last = FIRST + LOOSE_BP - 1
  const [a, b] = loosePairs[last].map((r) => r.atoms.get("C1'")!)
  const top = Math.atan2(-(b.z - a.z), b.x - a.x)
  const reach = 5 + 24 * open
  const free = smooth(unit(open * 4))
  const moves: Matrix4[][] = []
  let angle = 0
  for (let i = last; i >= FIRST; i--) {
    const from = last - i
    const apart = smooth(unit(1 - from / reach))
    const turn = angle - (top - from * STEP.angle)
    moves[i] = [-1, 1].map((side) => {
      const out = side * PULL * open * apart
      return new Matrix4().makeRotationY(turn).setPosition(Math.cos(angle) * out, 0, -Math.sin(angle) * out)
    })
    angle -= STEP.angle * (1 - free * smooth(unit(apart * 2)))
  }
  // The base pairs beyond the loose thread are only in the picture while it is closed: they turn with its two ends.
  for (let i = 0; i < DETAILED_BP; i++) moves[i] ??= moves[i < FIRST ? FIRST : last].map((m) => new Matrix4().extractRotation(m))
  return moves
}

function detailedHelix() {
  const group = new Group()
  const PER_PAIR = PHONE ? 3 : 5
  const rings = (DETAILED_BP - 1) * PER_PAIR + 1
  const tubes = STRANDS.map((color) => {
    const tube = new Tube(rings, PHONE ? 7 : 10)
    group.add(shown(new Mesh(tube.geometry, matte(color))))
    return tube
  })
  /** Nearest to the middle first, so that the ones in the picture are always the first of the list. */
  const fromMiddle = (indices: number[]) => indices.sort((a, b) => Math.abs(a - CENTRE) - Math.abs(b - CENTRE))
  // One shape for each of the 24 bases of 1BNA, drawn once in every copy.
  const copies = [new Matrix4()]
  for (let c = 1; c < COPIES; c++) copies.push(copies[c - 1].clone().multiply(toNext))
  const plates = Array.from({ length: 24 }, (_, n) => {
    const [j, s] = [n >> 1, n & 1]
    const mesh = shown(new InstancedMesh(plate(loosePairs[j][s]), plateMaterial, COPIES))
    group.add(mesh)
    return { mesh, s, pairs: fromMiddle(Array.from({ length: COPIES }, (_, c) => c * 12 + j)) }
  })
  const order = fromMiddle(Array.from({ length: DETAILED_BP }, (_, i) => i))
  const links = many(new CylinderGeometry(1, 1, 1, PHONE ? 5 : 8, 1, true), matte('#ffffff'), Array.from({ length: DETAILED_BP * 2 }, () => new Matrix4()), Array.from({ length: DETAILED_BP * 2 }, (_, n) => STRANDS[n % 2]))
  group.add(links)
  const own = ([0, 1] as const).map((s) => loosePairs.map((_, i) => phosphorus(i, s)))
  const sugars = ([0, 1] as const).map((s) => loosePairs.map((pair) => pair[s].atoms.get("C1'")!))

  /** A smooth line through the points; `at` counts in base pairs. Beyond both ends it goes on straight. */
  const lineAt = (p: Vector3[], at: number, out: Vector3) => {
    const i = Math.min(Math.max(Math.floor(at), 0), DETAILED_BP - 2)
    const t = at - i
    const point = (n: number) => (n < 0 ? before.copy(p[0]).multiplyScalar(2).sub(p[1]) : n >= DETAILED_BP ? after.copy(p[DETAILED_BP - 1]).multiplyScalar(2).sub(p[DETAILED_BP - 2]) : p[n])
    return out
      .set(0, 0, 0)
      .addScaledVector(point(i - 1), ((2 - t) * t - 1) * t * 0.5)
      .addScaledVector(point(i), ((3 * t - 5) * t * t + 2) * 0.5)
      .addScaledVector(point(i + 1), ((4 - 3 * t) * t + 1) * t * 0.5)
      .addScaledVector(point(i + 2), (t - 1) * t * t * 0.5)
  }
  const [before, after] = [new Vector3(), new Vector3()]
  /** The place on each strand next to each sugar, in base pairs. It is found once, on the closed helix, and then stays. */
  const feet = own.map((p, s) =>
    sugars[s].map((sugar, i) => {
      let [best, least] = [i, Infinity]
      for (let at = i - 1.5; at <= i + 1.5; at += 0.125) {
        const away = lineAt(p, at, new Vector3()).distanceToSquared(sugar)
        if (away < least) [best, least] = [at, away]
      }
      return best
    }),
  )
  const tips = [new Vector3(), new Vector3()]
  const [at, turn, foot, matrix, along, step] = [new Vector3(), new Quaternion(), new Vector3(), new Matrix4(), new Vector3(), new Quaternion()]
  const one = new Vector3(1, 1, 1)
  const placed = own.map((points) => points.map((p) => p.clone()))
  const line = Array.from({ length: rings }, () => new Vector3())
  const frames = Array.from({ length: rings }, () => new Quaternion())
  return {
    group,
    /** The upper ends of the strands of the loose thread. */
    tips,
    /** Shows `pairs` base pairs around the middle, with the strands pulled apart by `open`, along the thread if there is one. */
    pose(open: number, pairs: number, thread?: Thread) {
      const moves = openedAt(open)
      if (thread)
        for (let i = 0; i < DETAILED_BP; i++) {
          // The base pair goes to its place on the thread and turns with it.
          placeAt(thread, i - CENTRE, at, turn)
          matrix.compose(at, turn, one).multiply(shift.makeTranslation(0, -(i - CENTRE) * RISE_NM, 0))
          for (const move of moves[i]) move.premultiply(matrix)
        }
      const [low, high] = [CENTRE - (pairs - 1) / 2, CENTRE + (pairs - 1) / 2]
      const inPicture = (i: number) => i >= low - 0.5 && i <= high + 0.5
      for (const s of [0, 1] as const) {
        own[s].forEach((p, i) => placed[s][i].copy(p).applyMatrix4(moves[i][s]))
        tips[s].copy(placed[s][FIRST + LOOSE_BP - 1])
        for (let r = 0; r < rings; r++) lineAt(placed[s], low + ((high - low) * r) / (rings - 1), line[r])
        const ahead = Y.clone()
        const frame = new Quaternion()
        for (let r = 0; r < rings; r++) {
          along.subVectors(line[Math.min(r + 1, rings - 1)], line[Math.max(r - 1, 0)]).normalize()
          frame.premultiply(step.setFromUnitVectors(ahead, along))
          ahead.copy(along)
          frames[r].copy(frame)
        }
        tubes[s].write(STRAND, (r, to, turned) => {
          to.copy(line[r])
          turned.copy(frames[r])
        })
      }
      let count = 0
      for (const i of order) {
        if (!inPicture(i)) break
        for (const s of [0, 1] as const) links.setMatrixAt(count++, between(lineAt(placed[s], feet[s][i], foot), at.copy(sugars[s][i]).applyMatrix4(moves[i][s]), 0.07))
      }
      links.count = count
      links.instanceMatrix.needsUpdate = true
      for (const { mesh, s, pairs: inCopies } of plates) {
        let n = 0
        for (const i of inCopies) {
          if (!inPicture(i)) break
          mesh.setMatrixAt(n++, matrix.multiplyMatrices(moves[i][s], copies[Math.floor(i / 12)]))
        }
        mesh.count = n
        mesh.instanceMatrix.needsUpdate = true
      }
    },
  }
}
const shift = new Matrix4()
const plateMaterial = matte('#ffffff', { vertexColors: true })
const shown = <M extends Mesh>(mesh: M) => {
  mesh.frustumCulled = false
  return mesh
}

// ---- The long thread and its beads.

/** The most nucleosomes in the picture. By then both ends of the chain are outside of it. */
const MOST = PHONE ? 40 : 60
const RINGS = PHONE ? 1400 : 2400

export interface Model {
  group: Group
  /** Shows the model at a place of the slider, with the strands pulled apart this much. */
  show(pack: number, open: number): void
  tips: Vector3[]
}

/** Needs the shapes of the histones, so the chromatin has to be built before. */
export function* model(): Generator<void, Model, void> {
  const group = new Group()
  yield
  const helix = detailedHelix()
  helix.pose(0, LOOSE_BP)
  yield
  const skin = matte(DNA)
  const tube = new Tube(RINGS, PHONE ? 6 : 9)
  const thread = shown(new Mesh(tube.geometry, skin))
  const protein = matte('#ffffff', { vertexColors: true })
  const { coarse, fine } = histoneShapes
  const beads = [PHONE ? coarse! : fine!, coarse!].map((shape) => {
    const mesh = new InstancedMesh(shape, protein, MOST + 1)
    mesh.frustumCulled = false
    return mesh
  })
  group.add(helix.group, thread, ...beads)
  yield

  const radius = HELIX / NM / 2
  // The place of the slider where all base pairs of the detailed helix are in the picture. From there on the thread is plain.
  let plainFrom = 0.05
  while (pieceAt(plainFrom, MOST).pairs < DETAILED_BP) plainFrom += 0.001
  let shownPack = -1
  let shownOpen = -1
  const show = (pack: number, open: number) => {
    // The strands close again as soon as the packing starts.
    const apart = open * (1 - smooth(unit(pack / 0.03)))
    if (pack === shownPack && apart === shownOpen) return
    const { pairs, wound } = pieceAt(pack, MOST)
    const now = pack > 0.05 ? threadAt(wound) : undefined
    // The helix stays as long as its strands can be told apart. Then the plain thread comes up around it, and once that is
    // solid, the helix inside it is not drawn any more.
    const solid = smooth(unit((pack - plainFrom + 0.07) / 0.07))
    helix.group.visible = solid < 1
    if (helix.group.visible) helix.pose(apart, Math.min(pairs, DETAILED_BP), now)
    shownOpen = apart
    if (pack === shownPack) return
    shownPack = pack
    skin.opacity = solid
    skin.transparent = solid < 1
    thread.visible = solid > 0
    // At first it is a little wider, so that no strand sticks out of it.
    if (now && thread.visible) tube.write(radius + 0.14 * (1 - smooth(unit((pack - plainFrom) / 0.08))), (i, at, turn) => placeAt(now, (i / (RINGS - 1) - 0.5) * pairs, at, turn))
    const near = pack <= 0.62
    const mesh = beads[near ? 0 : 1]
    beads[near ? 1 : 0].visible = false
    // The proteins come from the side while the thread starts to wind around them, first in the middle.
    const matrix = new Matrix4()
    let count = 0
    if (now)
      for (let k = -MOST / 2; k <= MOST / 2; k++) {
        const inside = smooth(unit((pairs / 2 - Math.abs(k) * REPEAT_BP) / 90)) * smooth(unit(wound / 0.22))
        if (inside < 0.02) continue
        matrix.makeRotationY(k * now.angle).setPosition(0, k * now.shift, 0).multiply(now.histones(inside))
        mesh.setMatrixAt(count++, matrix)
      }
    mesh.count = count
    mesh.visible = count > 0
    mesh.instanceMatrix.needsUpdate = true
  }
  show(0, 0)
  return { group, show, tips: helix.tips }
}
