// Scale 1, metres: the man as a cutaway model, and his hip bone and the other bones of his trunk inside him.
import { BackSide, BufferGeometry, CatmullRomCurve3, Color, DoubleSide, Float32BufferAttribute, Group, Mesh, SphereGeometry, TubeGeometry, Vector3, type Material } from 'three'
import { glow, inner, matte, vec } from '../look.ts'
import { BODY_TURN, HIP } from '../path.ts'
import { BLADE_PROFILE, CREST_THICKNESS, MAN, RIM_LENGTH, RIM_PROFILE } from '../sizes.ts'
import { FACE, hair, HAIR_ENDS, shorts, SHORTS_ENDS, skin } from './figure.ts'
import { block, joined, measure, mirrored, PHONE, surface, Threads, type Fade, type Making } from './kit.ts'

export function crestCurve(side: number): CatmullRomCurve3 {
  return new CatmullRomCurve3(
    [[0.1, 0.965, 0.072], [0.117, 1.012, 0.064], [HIP.x, HIP.y, HIP.z], [0.115, 1.032, -0.024], [0.078, 1.008, -0.065], [0.042, 0.985, -0.078]].map(
      ([x, y, z]) => new Vector3(x * side, y, z),
    ),
  )
}

type Triple = [number, number, number]
/** Where the thigh bones end, sideways. */
const KNEE = 0.088

const unit = (x: number) => Math.min(1, Math.max(0, x))
const smooth = (x: number) => x * x * (3 - 2 * x)
const mix = (a: number, b: number, k: number) => a + (b - a) * k

// ---- The hip bone: its rim, and the blade below it.

const RIM_PARTS = 160
/** In the measured bones the rim is thickest in front 6 cm behind its front end. Here that is the place where the journey goes in. */
const THICKEST_AT = 0.06

/** A value of one of the tables in sizes.ts, this many metres behind the front end of a real rim. */
function measured(table: number[], behind: number): number {
  const at = Math.min(table.length - 1.0001, Math.max(0, behind / 0.02))
  const i = Math.floor(at)
  return mix(table[i], table[i + 1], smooth(at - i))
}

/**
 * The rim of one hip bone in even steps from its front end to its back end, with the thickness of the rim and of the blade
 * 2.5 cm below it. The thickest point is measured in one study, the way the thickness changes along the rim in another.
 */
export function rimOf(side: number) {
  const curve = crestCurve(side)
  const points = curve.getSpacedPoints(RIM_PARTS)
  const step = curve.getLength() / RIM_PARTS
  const hip = new Vector3(HIP.x * side, HIP.y, HIP.z)
  const top = points.reduce((best, p, i) => (p.distanceToSquared(hip) < points[best].distanceToSquared(hip) ? i : best), 0)
  const rim = [...RIM_PROFILE]
  rim[Math.round(THICKEST_AT / 0.02)] = CREST_THICKNESS
  /** The same place on a real rim, in metres behind its front end. */
  const behind = (i: number) => (i <= top ? (THICKEST_AT * i) / top : THICKEST_AT + ((RIM_LENGTH - THICKEST_AT) * (i - top)) / (RIM_PARTS - top))
  // Around the place where the journey goes in, the rim keeps its full thickness: the sponge inside it is built for that.
  const full = (i: number) => 1 - smooth(unit((Math.abs(i - top) * step - 0.013) / 0.017))
  return {
    points,
    top,
    rim: points.map((_, i) => mix(measured(rim, behind(i)), CREST_THICKNESS, full(i))),
    blade: points.map((_, i) => measured(BLADE_PROFILE, behind(i))),
  }
}

/** Where the blade ends below: above the hip joint in front, at the sacrum behind. Drawn by eye. */
const bladeEnd = (side: number) =>
  new CatmullRomCurve3([[0.094, 0.915, 0.036], [0.092, 0.898, 0.012], [0.07, 0.905, -0.03], [0.04, 0.935, -0.07]].map(([x, y, z]) => new Vector3(x * side, y, z)))

/**
 * The blade of one hip bone, from the rim down to the hip joint: a curved plate with the measured thickness below the rim.
 * It hangs from the inner side of the rim, so the rim stands out over it on the outside, as on a real hip bone.
 */
function blade(side: number): BufferGeometry {
  const { points, rim, blade } = rimOf(side)
  const low = bladeEnd(side)
  const [across, down] = PHONE ? [44, 14] : [72, 22]
  /** A round border: the plate gets thinner over the last part `width` and ends in a line. */
  const border = (from: number, width: number) => (from >= width ? 1 : Math.sqrt(1 - (1 - from / width) ** 2))
  let middle: Vector3[] = []
  const thick: number[] = []
  const inwards: number[] = []
  for (let i = 0; i <= across; i++) {
    // More points close to the two borders, where the plate curves around.
    const a = (1 - Math.cos((i / across) * Math.PI)) / 2
    const at = a * RIM_PARTS
    const n = Math.min(RIM_PARTS - 1, Math.floor(at))
    const from = points[n].clone().lerp(points[n + 1], at - n)
    const [ofRim, ofBlade] = [mix(rim[n], rim[n + 1], at - n), mix(blade[n], blade[n + 1], at - n)]
    const to = low.getPoint(a)
    // The second table was measured 2.5 cm below the top of the rim.
    const measuredAt = Math.min(0.45, (0.025 - ofRim / 2) / from.distanceTo(to))
    for (let k = 0; k <= down; k++) {
      const v = Math.sin(((k / down) * Math.PI) / 2)
      const p = from.clone().lerp(to, v)
      p.x -= side * 0.012 * Math.sin(v * Math.PI)
      middle.push(p)
      // Towards the hip joint it gets thick again, by eye.
      thick.push(mix(ofBlade, 0.021, smooth(unit((v - 0.5) / 0.5))) * border(Math.min(a, 1 - a), 0.045) * border(1 - v, 0.1))
      inwards.push(Math.max(0, ofRim / 2 - ofBlade / 2 - 0.0008) * (1 - smooth(unit(v / measuredAt))))
    }
  }
  const at = (i: number, k: number) => middle[Math.min(across, Math.max(0, i)) * (down + 1) + Math.min(down, Math.max(0, k))]
  /** The direction away from the plate at each of its points, to the outer side of the body. */
  const outwards = () =>
    middle.map((_, n) => {
      const [i, k] = [Math.floor(n / (down + 1)), n % (down + 1)]
      const out = at(i + 1, k).clone().sub(at(i - 1, k)).cross(at(i, k + 1).clone().sub(at(i, k - 1))).normalize()
      return out.x * side < 0 ? out.negate() : out
    })
  const first = outwards()
  middle = middle.map((p, n) => p.clone().addScaledVector(first[n], -inwards[n]))
  const out = outwards()
  const position: number[] = []
  const index: number[] = []
  for (const face of [1, -1]) {
    const base = position.length / 3
    for (let i = 0; i <= across; i++)
      for (let k = 0; k <= down; k++) {
        const n = i * (down + 1) + k
        const p = middle[n].clone().addScaledVector(out[n], (face * thick[n]) / 2)
        position.push(p.x, p.y, p.z)
        if (i === 0 || k === 0) continue
        const [a, b, c, d] = [base + n - down - 2, base + n - down - 1, base + n, base + n - 1]
        // Both faces look away from the middle of the plate.
        if (face * side > 0) index.push(a, b, c, a, c, d)
        else index.push(a, c, b, a, d, c)
      }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(position, 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}

// ---- The other bones in the trunk, drawn by eye: 24 vertebrae, twelve pairs of ribs, breastbone, sacrum, the front of the pelvis, thigh bones.

/** Where the skin is at a height, going from the middle of the body to the front (1) or to the back (-1). */
function skinAt(x: number, y: number, towards: 1 | -1): number {
  let [inside, outside] = [-0.01, towards * 0.25]
  for (let i = 0; i < 22; i++) {
    const z = (inside + outside) / 2
    if (skin(x, y, z) < 0) inside = z
    else outside = z
  }
  return inside
}

interface Vertebra {
  y: number
  z: number
  /** Half its width, height and depth. */
  half: Triple
}

/** From the lowest one of the loin up to the one that carries the head: five of the loin, twelve of the chest, seven of the neck. */
export function vertebrae(): Vertebra[] {
  const heights: number[] = []
  for (let i = 0, y = 1.022; i < 24; i++) {
    heights.push(y)
    y += i < 4 ? 0.0365 : i === 4 ? 0.033 : i < 16 ? 0.0302 - (i - 5) * 0.0008 : i === 16 ? 0.02 : 0.0162
  }
  return heights.map((y, i) => {
    const high = ((heights[i + 1] ?? 2 * y - heights[i - 1]) - (heights[i - 1] ?? 2 * y - heights[i + 1])) / 2
    const k = i < 5 ? 0 : i < 17 ? (i - 5) / 11 : 1
    const half: Triple = i < 5 ? [0.0245 - 0.0004 * i, 0.37 * high, 0.0175] : i < 17 ? [mix(0.021, 0.0155, k), 0.37 * high, mix(0.0165, 0.012, k)] : [i === 23 ? 0.017 : 0.0125, 0.36 * high, 0.0088]
    // They follow the back, deeper under it in the loin than in the neck.
    return { y, z: skinAt(0.02, y, -1) + mix(0.062, 0.045, i / 23), half }
  })
}

function otherBones(): BufferGeometry {
  const parts: BufferGeometry[] = []
  const spine = vertebrae()
  // The line of the back is rounded off, so that no vertebra stands out of its row.
  const z = spine.map((_, i) => {
    const near = spine.slice(Math.max(0, i - 1), i + 2)
    return near.reduce((sum, v) => sum + v.z, 0) / near.length
  })
  const small = PHONE ? 0.45 : 0.6
  for (const [i, { y, half }] of spine.entries()) {
    parts.push(block([0, y, z[i]], half, 3.4, 0, small))
    // The spine behind it, and the two arms to the sides. In the neck they are short.
    const long = i < 17 ? 1 : 0.55
    parts.push(block([0, y - 0.25 * half[1], z[i] - half[2] - 0.011 * long], [0.0045, 0.4 * half[1] + 0.002, 0.017 * long], 3, 0.35, small))
    parts.push(block([0, y, z[i] - half[2] * 0.75], [half[0] + (i < 5 ? 0.022 : 0.013) * long, 0.0058, 0.0058], 4, 0, small))
  }

  // Ribs: twelve pairs, one at each vertebra of the chest. Seven reach the breastbone, three end on the rib above, two end free.
  const widths = [0.052, 0.07, 0.085, 0.098, 0.108, 0.115, 0.12, 0.122, 0.121, 0.118, 0.112, 0.1]
  const ends = [2.96, 2.96, 2.96, 2.96, 2.96, 2.96, 2.96, 2.72, 2.5, 2.28, 1.95, 1.5]
  const fronts: Vector3[] = []
  const margin: Vector3[][] = [[], []]
  for (let r = 0; r < 12; r++) {
    const from = spine[16 - r]
    const [wide, end] = [widths[r], ends[r]]
    // How far it has come down at its front end, and how much of that it rises again at the very front, as the cartilage does.
    const rise = r < 7 ? 0.006 * r : 0.03
    const fall = r < 7 ? (from.y - (1.427 - 0.0255 * r) + 0.94 * rise) / 0.99 : 0.1
    const front = (a: number) => (1 - Math.cos(a)) / 2
    const height = (a: number) => from.y - fall * front(a) + rise * front(a) ** 6
    // It keeps the same distance from the skin of the back and of the front.
    const [back, ahead] = [skinAt(0.03, from.y, -1) + 0.026, skinAt(0.02, height(Math.min(end, 2.6)), 1) - 0.022]
    const start = Math.asin(Math.min(0.9, (from.half[0] + 0.003) / wide))
    for (const side of [-1, 1]) {
      const points = Array.from({ length: 25 }, (_, k) => {
        const a = start + (k / 24) * (end - start)
        return new Vector3(side * wide * Math.sin(a), height(a), (back + ahead) / 2 - ((ahead - back) / 2) * Math.cos(a))
      })
      if (side === 1 && r < 7) fronts.push(points[24])
      if (r > 5 && r < 10) margin[(side + 1) / 2].unshift(points[24])
      parts.push(new TubeGeometry(new CatmullRomCurve3(points), PHONE ? 32 : 48, 0.0046, PHONE ? 6 : 8))
    }
  }
  // The three pairs that end on the rib above them: their cartilage runs up along the edge of the chest to the seventh.
  for (const line of margin) parts.push(new TubeGeometry(new CatmullRomCurve3(line), 24, 0.004, PHONE ? 6 : 8))
  // The breastbone lies between the front ends of the first seven pairs: a short upper piece and a long one.
  const piece = (top: Vector3, bottom: Vector3, wide: number) => {
    const [length, lean] = [top.distanceTo(bottom), Math.atan2(top.z - bottom.z, top.y - bottom.y)]
    parts.push(block([0, (top.y + bottom.y) / 2, (top.z + bottom.z) / 2 + 0.003], [wide, length / 2 + 0.008, 0.0055], 3, lean, small))
  }
  piece(new Vector3(0, fronts[0].y + 0.012, fronts[0].z), fronts[1], 0.024)
  piece(fronts[1], new Vector3(0, fronts[6].y - 0.006, fronts[6].z), 0.016)

  // The sacrum, wide above and narrow below, the front of the pelvis, the hip joints and the thigh bones.
  const sacrum = block([0, 0, 0], [0.05, 0.056, 0.015], 2.6, 0, small)
  const p = sacrum.getAttribute('position')
  for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (0.42 + 0.58 * unit((p.getY(i) + 0.056) / 0.112) ** 0.8))
  sacrum.computeVertexNormals()
  parts.push(sacrum.rotateX(-0.3).translate(0, 0.951, -0.077))
  for (const side of [-1, 1]) {
    const bar = (points: Triple[], radius: number) =>
      parts.push(new TubeGeometry(new CatmullRomCurve3(points.map(([x, y, z]) => new Vector3(x * side, y, z))), 40, radius, 12))
    bar([[0.092, 0.908, 0.024], [0.055, 0.905, 0.058], [0.008, 0.888, 0.068]], 0.0085)
    bar([[0.09, 0.9, 0.004], [0.066, 0.845, -0.012], [0.045, 0.838, 0.018], [0.01, 0.878, 0.064]], 0.008)
    parts.push(block([side * 0.1, 0.905, 0.012], [0.024, 0.024, 0.024]))
    bar([[0.1, 0.905, 0.012], [0.128, 0.878, 0.006], [0.126, 0.82, 0.004], [KNEE, 0.52, 0.002]], 0.0135)
  }
  return joined(parts)
}

/** The opening in the front of the trunk, from the chest to the thigh. Deeper layers have a smaller one, so they show as steps. */
function opening(step: number): string {
  const [left, low, high, back] = [-0.036 + step, 0.785 + step, 1.44 - step, -0.012 + step]
  const middle = `vec2(${((left + 0.5) / 2).toFixed(4)}, ${((low + high) / 2).toFixed(4)})`
  const half = `vec2(${((0.5 - left) / 2).toFixed(4)}, ${((high - low) / 2).toFixed(4)})`
  const corner = 0.045
  const q = `(abs(p.xy - ${middle}) - ${half} + ${corner})`
  const box = `length(max(${q}, 0.0)) + min(max(${q}.x, ${q}.y), 0.0) - ${corner}`
  // The arm hangs beside the opening and stays whole.
  return `max(max(${box}, ${back.toFixed(4)} - p.z), p.x - ${BESIDE})`
}
const BESIDE = '(0.166 + 0.1 * (1.33 - p.y))'
const beside = (y: number) => 0.166 + 0.1 * (1.33 - y)

export function* body(): Making {
  const man = new Group()
  const put = (geometry: BufferGeometry, material: Material, order = 10) => {
    const mesh = new Mesh(geometry, material)
    mesh.renderOrder = order
    man.add(mesh)
  }

  // One skin from head to toe. Head, hands and feet are measured on a finer grid; the pieces overlap a little and
  // follow the same shape, so no seam shows.
  const isHand = (x: number, y: number) => y < 0.862 && Math.abs(x) > 0.225
  const large = yield* measure(skin, [-0.33, 0.06, -0.15], [0.33, 1.53, 0.16], 0.0075, 0.02, true)
  const pieces = [yield* surface(large, 0, -1, (x, y) => y > 0.075 && y < 1.512 && !isHand(x, y + 0.012))]
  yield
  pieces.push(yield* surface(yield* measure(skin, [-0.105, 1.485, -0.13], [0.105, 1.775, 0.13], 0.0027, 0.004, true), 0, -1, (_, y) => y > 1.5))
  yield
  const hand = yield* surface(yield* measure(skin, [0.21, 0.64, -0.03], [0.31, 0.885, 0.12], 0.0028, 0.004), 0, -1, isHand)
  const foot = yield* surface(yield* measure(skin, [0.015, -0.012, -0.1], [0.18, 0.1, 0.24], 0.0035, 0.004), 0, -1, (_, y) => y < 0.088)
  pieces.push(hand, mirrored(hand), foot, mirrored(foot))
  const whole = joined(pieces)
  yield

  // Skin, fat and muscle: three depths of the same shape, each opened a little less than the one above it.
  const openings = [opening(0), opening(0.012), opening(0.024)]
  const own = { ownColor: true, haze: 0.2, cleanCut: true }
  const skinColor = matte('#e8cdbf', { ...own, cut: openings[0], paint: FACE, edge: 0.3, rim: 0.16 })
  const surfaces: Material[] = [skinColor]
  put(whole, skinColor)
  const inTrunk = (x: number, y: number) => y > 0.7 && y < 1.5 && Math.abs(x) < beside(y)
  const nearOpening = (x: number, y: number) => x > -0.075 && inTrunk(x, y)
  for (const [color, under, cut] of [['#dcc48c', 0.007, openings[1]], ['#a9524a', 0.015, openings[2]]] as const) {
    const layer = matte(color, { ...own, cut })
    put(yield* surface(large, -under, -1, nearOpening), layer)
    surfaces.push(layer)
    yield
  }
  const back = inner('#6e2f2c', { side: BackSide, cut: openings[2] })
  put(yield* surface(large, -0.0155, -1, inTrunk), back, 9)
  surfaces.push(back)
  yield

  const hairColor = matte('#5a3b28', { ...own, cut: HAIR_ENDS, edge: 0.12, rim: 0.3, grain: [210, 0.55] })
  put(yield* surface(yield* measure(hair, [-0.1, 1.54, -0.13], [0.1, 1.775, 0.11], 0.0027, 0.004, true), 0, -1), hairColor)
  const cloth = matte('#4f6076', { ...own, cut: `min(${openings[0]}, ${SHORTS_ENDS})`, edge: 0.35, grain: [150, 0.12] })
  const trousers = yield* measure(shorts, [-0.23, 0.615, -0.16], [0.23, 0.99, 0.16], 0.0075, 0.01, true)
  put(yield* surface(trousers, 0, -1), cloth)
  surfaces.push(hairColor, cloth)

  // What was cut away stays as a thin film, so the outline of the man is whole.
  const film = matte('#f0dfd6', { ...own, cleanCut: false, glass: 0.05, edge: 0.35, cut: `-(${openings[0]})` })
  put(yield* surface(large, 0, -1, nearOpening), film, 12)
  yield

  // The rim of the hip bone is cut open where the camera flies in, and the sponge inside it shows.
  const radius = CREST_THICKNESS / 2
  const right = crestCurve(1)
  const along = right.getTangent(right.getUtoTmapping(0.5, 0))
  const out = new Vector3(1, 0, 0).addScaledVector(along, -along.x).normalize()
  const window = `-min(dot(p - ${vec(HIP)}, ${vec(out)}) - 0.0012, 0.0115 - abs(dot(p - ${vec(HIP)}, ${vec(along)})))`
  const bone = matte('#ded3bb', { cut: window })
  const boneInside = inner('#8a7455', { side: BackSide, cut: window })
  const skeleton = new Group()
  const white = new Color('#ffffff')
  for (const side of [-1, 1]) {
    const { points, rim } = rimOf(side)
    for (const [material, less] of [[bone, 0], [boneInside, 0.0008]] as const) {
      const tube = new Threads()
      tube.add(points, rim.map((thick) => thick / 2 - less), points.map(() => white), PHONE ? 32 : 48)
      skeleton.add(new Mesh(tube.build(), material))
    }
    for (const end of [0, points.length - 1]) {
      const tip = new Mesh(new SphereGeometry(rim[end] / 2, 32, 20), bone)
      tip.geometry.translate(points[end].x, points[end].y, points[end].z)
      skeleton.add(tip)
    }
  }
  yield
  const boneByEye = matte('#cfc4ae', { side: DoubleSide, edge: 0.4 })
  // The blade goes up into the rim. Where the rim is open, that part of it is left out.
  const inRim = `max(length(cross(p - ${vec(HIP)}, ${vec(along)})) - ${(radius - 0.0004).toFixed(5)}, abs(dot(p - ${vec(HIP)}, ${vec(along)})) - 0.0135)`
  const bladeBone = matte('#cfc4ae', { edge: 0.4, cut: inRim })
  const blades = new Mesh(joined([blade(1), blade(-1)]), bladeBone)
  yield
  const others = new Mesh(otherBones(), boneByEye)
  const light = glow('#ffd2a6', HIP, 0.07)

  const group = new Group()
  const placed = new Group()
  placed.add(man, skeleton, others, blades, light)
  for (const part of placed.children) part.position.sub(HIP)
  placed.rotation.y = BODY_TURN
  group.add(placed)
  const fade = (material: Material, ...stops: [number, number][]): Fade => ({ material, stops })
  return {
    name: 'body',
    group,
    unit: 1,
    size: MAN.stature,
    fades: [
      ...surfaces.map((m) => fade(m, [0.45, 1], [0.24, 0.3], [0.09, 0])),
      fade(film, [1.5, 0.75], [0.5, 0.45], [0.22, 0]),
      fade(light.material, [3.5, 0.6], [0.5, 0.4], [0.06, 0]),
      ...[boneByEye, bladeBone].map((m) => fade(m, [0.09, 1], [0.025, 0])),
      ...[bone, boneInside].map((m) => fade(m, [0.004, 1], [0.0012, 0])),
    ],
  }
}
