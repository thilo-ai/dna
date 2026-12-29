// Scale 1, metres: the man as a cutaway model, and the rim of his hip bone inside him.
import { BackSide, BufferGeometry, CatmullRomCurve3, DoubleSide, Float32BufferAttribute, Group, Mesh, SphereGeometry, TubeGeometry, Vector3, type Material } from 'three'
import { glow, inner, matte, vec } from '../look.ts'
import { BODY_TURN, HIP } from '../path.ts'
import { CREST_THICKNESS, MAN } from '../sizes.ts'
import { FACE, hair, HAIR_ENDS, shorts, SHORTS_ENDS, skin } from './figure.ts'
import { block, joined, measure, mirrored, surface, type Fade, type Making } from './kit.ts'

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

/** The opening in the front of the trunk, from the chest to the thigh. Deeper layers have a smaller one, so they show as steps. */
function opening(step: number): string {
  const [left, low, high, back] = [-0.012 + step, 0.785 + step, 1.38 - step, -0.012 + step]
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

/** Simple bones inside the trunk, drawn by eye. */
function otherBones(): BufferGeometry {
  const parts: BufferGeometry[] = []
  const spineZ = (y: number) => -0.062 - 0.018 * Math.sin(((y - 0.98) / 0.5) * 2 * Math.PI - 0.9)
  for (let i = 0; i < 21; i++) {
    const y = 0.995 + i * 0.0255
    const size = 1 - i * 0.022
    parts.push(block([0, y, spineZ(y)], [0.0235 * size, 0.0098, 0.018 * size], 3.4))
    parts.push(block([0, y - 0.006, spineZ(y) - 0.029 * size], [0.005, 0.006, 0.02 * size], 2.6, 0.35))
  }
  // Ribs: from the spine around to the breastbone; the lowest ones end earlier.
  for (let i = 0; i < 10; i++) {
    const y = 1.17 + i * 0.0262
    const wide = 0.121 - 0.05 * Math.max(0, (i - 5) / 4) ** 2 - 0.006 * Math.max(0, 2 - i)
    const deep = 0.093 - 0.03 * Math.max(0, (i - 5) / 4) ** 2
    const end = i < 3 ? 1.9 + i * 0.38 : 2.96
    for (const side of [-1, 1]) {
      const points = Array.from({ length: 25 }, (_, k) => {
        const a = 0.2 + (k / 24) * (end - 0.2)
        const front = (1 - Math.cos(a)) / 2
        return new Vector3(side * wide * Math.sin(a), y + 0.03 - 0.075 * front + (i < 3 ? 0 : 0.03 * front ** 6), -0.008 - deep * Math.cos(a) * 0.92)
      })
      parts.push(new TubeGeometry(new CatmullRomCurve3(points), 48, 0.0046, 8))
    }
  }
  parts.push(block([0, 1.32, 0.079], [0.017, 0.082, 0.006], 3, -0.12))
  // Sacrum, the plates of the hip bone below the rim, the front of the pelvis, and the thigh bones.
  parts.push(block([0, 0.947, -0.077], [0.042, 0.05, 0.014], 2.6, -0.3))
  for (const side of [-1, 1]) {
    const low = new CatmullRomCurve3([[0.094, 0.915, 0.036], [0.092, 0.898, 0.012], [0.07, 0.905, -0.03], [0.04, 0.935, -0.07]].map(([x, y, z]) => new Vector3(x * side, y, z)))
    const rim = crestCurve(side)
    const position: number[] = []
    const index: number[] = []
    const [n, m] = [40, 12]
    for (let i = 0; i <= n; i++)
      for (let k = 0; k <= m; k++) {
        const p = rim.getPoint(i / n).lerp(low.getPoint(i / n), k / m)
        p.x += side * 0.012 * Math.sin((k / m) * Math.PI) * -1
        position.push(p.x, p.y, p.z)
        if (i === 0 || k === 0) continue
        const at = i * (m + 1) + k
        index.push(at - m - 2, at - 1, at, at - m - 2, at, at - m - 1)
      }
    const plate = new BufferGeometry()
    plate.setAttribute('position', new Float32BufferAttribute(position, 3))
    plate.setIndex(index)
    plate.computeVertexNormals()
    parts.push(plate)
    const bar = (points: Triple[], radius: number) =>
      parts.push(new TubeGeometry(new CatmullRomCurve3(points.map(([x, y, z]) => new Vector3(x * side, y, z))), 40, radius, 12))
    bar([[0.092, 0.908, 0.024], [0.055, 0.905, 0.058], [0.008, 0.888, 0.068]], 0.0085)
    bar([[0.09, 0.9, 0.004], [0.066, 0.845, -0.012], [0.045, 0.838, 0.018], [0.01, 0.878, 0.064]], 0.008)
    parts.push(block([side * 0.1, 0.905, 0.012], [0.024, 0.024, 0.024]))
    bar([[0.1, 0.905, 0.012], [0.128, 0.878, 0.006], [0.126, 0.82, 0.004], [KNEE, 0.52, 0.002]], 0.0135)
  }
  return joined(parts)
}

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
  const inTrunk = (x: number, y: number) => y > 0.7 && y < 1.44 && Math.abs(x) < beside(y)
  const nearOpening = (x: number, y: number) => x > -0.05 && inTrunk(x, y)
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
  for (const side of [-1, 1]) {
    const curve = crestCurve(side)
    const tube = new TubeGeometry(curve, 160, radius, 48)
    skeleton.add(new Mesh(tube, bone), new Mesh(new TubeGeometry(curve, 160, radius - 0.0008, 48), boneInside))
    for (const end of [0, 1]) {
      const tip = new Mesh(new SphereGeometry(radius, 32, 20), bone)
      const at = curve.getPoint(end)
      tip.geometry.translate(at.x, at.y, at.z)
      skeleton.add(tip)
    }
  }
  const boneByEye = matte('#cfc4ae', { side: DoubleSide, edge: 0.4 })
  yield
  const others = new Mesh(otherBones(), boneByEye)
  const light = glow('#ffd2a6', HIP, 0.07)

  const group = new Group()
  const placed = new Group()
  placed.add(man, skeleton, others, light)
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
      fade(boneByEye, [0.09, 1], [0.025, 0]),
      ...[bone, boneInside].map((m) => fade(m, [0.004, 1], [0.0012, 0])),
    ],
  }
}
