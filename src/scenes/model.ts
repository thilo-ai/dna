// What the visitor plays with after the journey, in nanometres, along y: a loose double helix whose strands can be pulled apart,
// and the long thread that winds up into beads. The full nucleus around it is the one of the journey.
import {
  BufferGeometry, CylinderGeometry, DynamicDrawUsage, Float32BufferAttribute, Group, InstancedMesh, Matrix4, Mesh, Quaternion, Vector3, type BufferAttribute,
} from 'three'
import { next, REPEAT_BP, STEP } from '../dna.ts'
import { matte } from '../look.ts'
import { LOOSE_BP, pieceAt, placeAt, smooth, threadAt, unit } from '../pack.ts'
import { HELIX, NM } from '../sizes.ts'
import { HELIX_PAIRS, middleOf, moved, type Pair } from '../structures.ts'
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

// ---- The loose double helix.

/** How far each strand can be pulled to its side, in nanometres. */
export const PULL = 2.3

const loosePairs: Pair[] = (() => {
  const all = Array.from({ length: LOOSE_BP }, (_, i) => {
    const by = new Matrix4()
    for (let c = 0; c < Math.floor(i / 12); c++) by.multiply(next)
    return moved(HELIX_PAIRS[i % 12], by)
  })
  const x = new Vector3(1, 0, 0).projectOnPlane(STEP.axis).normalize()
  const upright = new Matrix4().makeBasis(x, STEP.axis, x.clone().cross(STEP.axis)).transpose()
  upright.multiply(new Matrix4().makeTranslation(STEP.at.clone().negate()))
  const heights = all.map((p) => middleOf(p).applyMatrix4(upright).y)
  const middle = heights.reduce((s, h) => s + h, 0) / LOOSE_BP
  return all.map((p) => moved(p, new Matrix4().makeTranslation(0, -middle, 0).multiply(upright)))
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
 * How every base pair moves when the strands are pulled apart from the top, 0 to 1. The helix has to unwind for that: the ends
 * that are held stay to the left and the right, and the part that is still closed turns.
 */
export function openedAt(open: number): Matrix4[][] {
  const [a, b] = loosePairs[LOOSE_BP - 1].map((r) => r.atoms.get("C1'")!)
  const top = Math.atan2(-(b.z - a.z), b.x - a.x)
  const reach = 5 + 24 * open
  const free = smooth(unit(open * 4))
  const moves: Matrix4[][] = []
  let angle = 0
  for (let i = LOOSE_BP - 1; i >= 0; i--) {
    const from = LOOSE_BP - 1 - i
    const apart = smooth(unit(1 - from / reach))
    const turn = angle - (top - from * STEP.angle)
    moves[i] = [-1, 1].map((side) => {
      const out = side * PULL * open * apart
      return new Matrix4().makeRotationY(turn).setPosition(Math.cos(angle) * out, 0, -Math.sin(angle) * out)
    })
    angle -= STEP.angle * (1 - free * smooth(unit(apart * 2)))
  }
  return moves
}

function looseHelix() {
  const group = new Group()
  const PER_PAIR = PHONE ? 3 : 5
  const rings = (LOOSE_BP - 1) * PER_PAIR + 1
  const tubes = STRANDS.map((color) => {
    const tube = new Tube(rings, PHONE ? 7 : 10)
    group.add(shown(new Mesh(tube.geometry, matte(color))))
    return tube
  })
  const plates = loosePairs.flatMap((pair, i) =>
    pair.map((residue, s) => {
      const geometry = plate(residue)
      const mesh = shown(new Mesh(geometry, plateMaterial))
      mesh.matrixAutoUpdate = false
      group.add(mesh)
      return { mesh, i, s }
    }),
  )
  const links = many(new CylinderGeometry(1, 1, 1, PHONE ? 5 : 8, 1, true), matte('#ffffff'), Array.from({ length: LOOSE_BP * 2 }, () => new Matrix4()), Array.from({ length: LOOSE_BP * 2 }, (_, n) => STRANDS[n % 2]))
  group.add(links)
  const own = ([0, 1] as const).map((s) => loosePairs.map((_, i) => phosphorus(i, s)))
  const sugars = ([0, 1] as const).map((s) => loosePairs.map((pair) => pair[s].atoms.get("C1'")!))
  /** The point of the strand next to each sugar, counted in rings. It is found once and then stays. */
  let nearest: number[][] | undefined
  const tips = [new Vector3(), new Vector3()]
  return {
    group,
    /** The upper ends of the strands. */
    tips,
    open(open: number) {
      const moves = openedAt(open)
      const lines = own.map((points, s) => {
        const p = points.map((point, i) => point.clone().applyMatrix4(moves[i][s]))
        const [first, last] = [p[0].clone().multiplyScalar(2).sub(p[1]), p[LOOSE_BP - 1].clone().multiplyScalar(2).sub(p[LOOSE_BP - 2])]
        tips[s].copy(p[LOOSE_BP - 1])
        const at = (i: number) => (i < 0 ? first : i >= LOOSE_BP ? last : p[i])
        return Array.from({ length: rings }, (_, r) => {
          const i = Math.min(Math.floor(r / PER_PAIR), LOOSE_BP - 2)
          const t = r / PER_PAIR - i
          return new Vector3()
            .addScaledVector(at(i - 1), ((2 - t) * t - 1) * t * 0.5)
            .addScaledVector(at(i), ((3 * t - 5) * t * t + 2) * 0.5)
            .addScaledVector(at(i + 1), ((4 - 3 * t) * t + 1) * t * 0.5)
            .addScaledVector(at(i + 2), (t - 1) * t * t * 0.5)
        })
      })
      nearest ??= lines.map((line, s) =>
        sugars[s].map((sugar, i) => {
          const at = sugar.clone().applyMatrix4(moves[i][s])
          return line.reduce((best, p, r) => (p.distanceToSquared(at) < line[best].distanceToSquared(at) ? r : best), 0)
        }),
      )
      lines.forEach((line, s) => {
        const before = Y.clone()
        const along = new Vector3()
        const frame = new Quaternion()
        const step = new Quaternion()
        const frames = line.map((_, r) => {
          along.subVectors(line[Math.min(r + 1, rings - 1)], line[Math.max(r - 1, 0)]).normalize()
          frame.premultiply(step.setFromUnitVectors(before, along))
          before.copy(along)
          return frame.clone()
        })
        tubes[s].write(STRAND, (r, at, turn) => {
          at.copy(line[r])
          turn.copy(frames[r])
        })
        sugars[s].forEach((sugar, i) => links.setMatrixAt(i * 2 + s, between(line[nearest![s][i]], sugar.clone().applyMatrix4(moves[i][s]), 0.07)))
      })
      links.instanceMatrix.needsUpdate = true
      for (const { mesh, i, s } of plates) {
        mesh.matrix.copy(moves[i][s])
        mesh.matrixWorldNeedsUpdate = true
      }
    },
  }
}
const plateMaterial = matte('#ffffff', { vertexColors: true })
const shown = (mesh: Mesh) => {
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
  const helix = looseHelix()
  helix.open(0)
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
  let shownPack = -1
  let shownOpen = -1
  const show = (pack: number, open: number) => {
    // The strands close again as soon as the packing starts.
    const apart = open * (1 - smooth(unit(pack / 0.03)))
    if (apart !== shownOpen) helix.open((shownOpen = apart))
    if (pack === shownPack) return
    shownPack = pack
    // The plain thread comes up around the helix. Once it is solid, the helix inside it is not drawn any more.
    const solid = smooth(unit((pack - 0.03) / 0.05))
    skin.opacity = solid
    skin.transparent = solid < 1
    thread.visible = solid > 0
    helix.group.visible = solid < 1
    if (!thread.visible) {
      for (const mesh of beads) mesh.visible = false
      return
    }
    const { pairs, wound } = pieceAt(pack, MOST)
    const now = threadAt(wound)
    // At first it is a little wider, so that no strand sticks out of it.
    const width = radius + 0.14 * (1 - smooth(unit((pack - 0.08) / 0.08)))
    tube.write(width, (i, at, turn) => placeAt(now, (i / (RINGS - 1) - 0.5) * pairs, at, turn))
    const near = pack <= 0.62
    const mesh = beads[near ? 0 : 1]
    beads[near ? 1 : 0].visible = false
    // The proteins come from the side while the thread starts to wind around them, first in the middle.
    const matrix = new Matrix4()
    let count = 0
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
