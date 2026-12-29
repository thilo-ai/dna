// Scale 2, millimetres: the sponge inside the hip bone. Curved bars that swell where they meet and flow into each other.
import { BufferGeometry, Color, Float32BufferAttribute, Group, IcosahedronGeometry, Mesh, Vector3 } from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { matte } from '../look.ts'
import { HIP, inBody } from '../path.ts'
import { CREST_THICKNESS, MM, STRUT_GAP, STRUT_THICKNESS } from '../sizes.ts'
import { crestCurve } from './body.ts'
import { ballAt, many, PHONE, random, Threads, type Making } from './kit.ts'

/** The bars are drawn thicker than measured, so that the sponge reads as one piece. */
const THICKER = 1.5
const PARTS = 4

interface Node {
  at: Vector3
  radius: number
  bars: Bar[]
}
interface Bar {
  ends: [Node, Node]
  /** Points along the bend, with the radius at each. */
  line: Vector3[]
  radii: number[]
}

const slope = new Vector3()
/** Distance to all these bars, melted together where they are close. The direction away from them goes to `slope`. */
function melted(p: Vector3, bars: Bar[]): number {
  const soft = 0.04
  let sum = 0
  slope.set(0, 0, 0)
  for (const { line, radii } of bars) {
    let best = Infinity
    let [bx, by, bz] = [0, 0, 1]
    for (let i = 0; i < line.length - 1; i++) {
      const a = line[i]
      const b = line[i + 1]
      const [dx, dy, dz] = [b.x - a.x, b.y - a.y, b.z - a.z]
      const t = Math.min(1, Math.max(0, ((p.x - a.x) * dx + (p.y - a.y) * dy + (p.z - a.z) * dz) / (dx * dx + dy * dy + dz * dz)))
      const [x, y, z] = [p.x - a.x - dx * t, p.y - a.y - dy * t, p.z - a.z - dz * t]
      const length = Math.sqrt(x * x + y * y + z * z)
      const d = length - radii[i] - (radii[i + 1] - radii[i]) * t
      if (d < best) [best, bx, by, bz] = [d, x / (length || 1), y / (length || 1), z / (length || 1)]
    }
    const weight = Math.exp(-best / soft)
    sum += weight
    slope.x += bx * weight
    slope.y += by * weight
    slope.z += bz * weight
  }
  slope.normalize()
  return -soft * Math.log(sum)
}

export function* bone(): Making {
  const rand = random(7)
  const any = () => new Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5)
  const thin = (STRUT_THICKNESS / MM / 2) * THICKER
  const gap = STRUT_GAP / MM / 2
  const curve = crestCurve(1)
  // The middle line of the rim, in millimetres from the end of the journey.
  const rim = curve.getPoints(160).map((p) => p.sub(HIP).divideScalar(MM)).map((p) => inBody(p.x, p.y, p.z)).filter((p) => p.length() < 19)
  const limit = CREST_THICKNESS / MM / 2 - 0.85
  // The rim is cut open on its outer side; there the sponge ends at the cut.
  const out = inBody(1, 0, 0)
  // The camera comes from +z: what stands in front of the last gap is left out.
  const inTheWay = (p: Vector3) => p.z > 0.4 && Math.hypot(p.x, p.y) < 0.42 + 0.27 * p.z

  // Places where bars meet: random, but never close together, and none in the gap we fly into.
  const apart = 0.6
  const grid = new Map<string, Node[]>()
  const cellOf = (v: number) => Math.floor(v / 1.1)
  const around = (p: Vector3) => {
    const found: Node[] = []
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++)
        for (let k = -1; k <= 1; k++) found.push(...(grid.get(`${cellOf(p.x) + i},${cellOf(p.y) + j},${cellOf(p.z) + k}`) ?? []))
    return found
  }
  const nodes: Node[] = []
  const reach = 10.6
  for (let i = 0; i < 90000; i++) {
    if (i % 1500 === 0) yield
    // Every third try is close to the end of the journey, so that no holes are left there.
    const at = any().multiplyScalar(i % 3 ? 2 * reach : 5)
    if (at.length() > reach || at.length() < gap + 0.16 || inTheWay(at)) continue
    const height = at.dot(out)
    // Deep inside and far to the side nothing would be seen.
    if (height > 1.5 || (at.length() > 5 && height < -3.6)) continue
    if (around(at).some((n) => n.at.distanceTo(at) < apart)) continue
    if (!rim.some((q) => q.distanceToSquared(at) < limit * limit)) continue
    const node = { at, radius: thin * (1.05 + 0.5 * rand()), bars: [] }
    nodes.push(node)
    const key = `${cellOf(at.x)},${cellOf(at.y)},${cellOf(at.z)}`
    grid.set(key, [...(grid.get(key) ?? []), node])
  }

  const joinedTo = (a: Node, b: Node) => a.bars.some((bar) => bar.ends.includes(b))
  const bars: Bar[] = []
  for (const [i, a] of nodes.entries()) {
    if (i % 100 === 0) yield
    const near = around(a.at)
      .filter((n) => n !== a && n.at.distanceTo(a.at) < 1.1)
      .sort((x, y) => x.at.distanceToSquared(a.at) - y.at.distanceToSquared(a.at))
    let made = 0
    for (const b of near) {
      if (made === 3) break
      if (joinedTo(a, b)) {
        made++
        continue
      }
      // Two bars that leave a place in nearly the same direction would only look like a lump.
      const crowded = ([from, to]: [Node, Node]) => {
        const way = to.at.clone().sub(from.at).normalize()
        return from.bars.some((bar) => bar.ends[bar.ends[0] === from ? 1 : 0].at.clone().sub(from.at).normalize().dot(way) > 0.72)
      }
      if (crowded([a, b]) || crowded([b, a])) continue
      const length = a.at.distanceTo(b.at)
      const bend = any().normalize().multiplyScalar(length * (0.2 + 0.3 * rand()))
      const middle = a.at.clone().add(b.at).multiplyScalar(0.5).add(bend)
      const waist = thin * (0.85 + 0.4 * rand())
      const line: Vector3[] = []
      const radii: number[] = []
      for (let i = 0; i <= PARTS; i++) {
        const t = i / PARTS
        line.push(new Vector3().addScaledVector(a.at, (1 - t) ** 2).addScaledVector(middle, 2 * t * (1 - t)).addScaledVector(b.at, t * t))
        const swell = Math.abs(2 * t - 1) ** 2.2
        radii.push(waist + ((t < 0.5 ? a : b).radius - waist) * swell)
      }
      if (line.some((p, i) => inTheWay(p) || p.length() < gap + radii[i] + 0.02)) continue
      const bar: Bar = { ends: [a, b], line, radii }
      a.bars.push(bar)
      b.bars.push(bar)
      bars.push(bar)
      made++
    }
  }

  // Two pieces: the bars around the last gap, and all others, which are out of sight once the camera is in the marrow.
  const piece = () => ({ position: [] as number[], normal: [] as number[], index: [] as number[] })
  const [inFront, others] = [piece(), piece()]
  let { position, normal, index } = others
  const p = new Vector3()
  /** From the middle outwards until the melted surface is reached. */
  const push = (from: Vector3, way: Vector3, start: number, all: Bar[]) => {
    let s = start
    for (let i = 0; i < 4; i++) {
      const d = melted(p.copy(from).addScaledVector(way, s), all)
      s = Math.min(start * 2.6, Math.max(start * 0.6, s - d))
      if (Math.abs(d) < 0.003) break
    }
    p.copy(from).addScaledVector(way, s)
    position.push(p.x, p.y, p.z)
    normal.push(slope.x, slope.y, slope.z)
  }

  const isNear = (at: Vector3) => at.length() < 4.4
  const far = new Threads()
  const white = new Color('#ffffff')
  const along = new Vector3()
  const way = new Vector3()
  for (const [i, bar] of bars.entries()) {
    if (i % 25 === 0) yield
    const middle = bar.line[Math.floor(PARTS / 2)]
    if (!isNear(middle)) {
      far.add(bar.line, bar.radii, bar.line.map(() => white), PHONE ? 6 : 7)
      continue
    }
    const close = middle.length() < 1.7
    ;({ position, normal, index } = close ? inFront : others)
    const [rings, sides] = close ? [20, 24] : PHONE ? [7, 9] : [9, 11]
    const all = [...new Set([...bar.ends[0].bars, ...bar.ends[1].bars])]
    const x = any()
    const y = new Vector3()
    for (let r = 0; r <= rings; r++) {
      const t = (r / rings) * PARTS
      const i = Math.min(PARTS - 1, Math.floor(t))
      const from = bar.line[i].clone().lerp(bar.line[i + 1], t - i)
      const start = bar.radii[i] + (bar.radii[i + 1] - bar.radii[i]) * (t - i)
      along.subVectors(bar.line[i + 1], bar.line[i]).normalize()
      x.addScaledVector(along, -x.dot(along)).normalize()
      y.crossVectors(along, x)
      const base = position.length / 3
      for (let s = 0; s < sides; s++) {
        const a = (s / sides) * 2 * Math.PI
        way.set(0, 0, 0).addScaledVector(x, Math.cos(a)).addScaledVector(y, Math.sin(a))
        push(from, way, start, all)
        if (r === 0) continue
        const [b, c] = [base + s, base + ((s + 1) % sides)]
        index.push(b - sides, c - sides, b, c - sides, c, b)
      }
    }
  }
  // A ball at every meeting place closes the side where no bar leaves.
  const balls = [1, 2, 6].map((detail) => {
    const ball = new IcosahedronGeometry(1, detail)
    ball.deleteAttribute('uv')
    ball.deleteAttribute('normal')
    return mergeVertices(ball, 1e-4)
  })
  const used = nodes.filter((n) => n.bars.length)
  for (const [i, node] of used.entries()) {
    if (i % 40 === 0) yield
    if (!isNear(node.at)) continue
    const close = node.at.length() < 1.7
    ;({ position, normal, index } = close ? inFront : others)
    const ball = balls[close ? 2 : 1]
    const base = position.length / 3
    const q = ball.getAttribute('position')
    for (let i = 0; i < q.count; i++) push(node.at, way.fromBufferAttribute(q, i), node.radius, node.bars)
    for (const i of ball.getIndex()!.array) index.push(base + i)
  }
  const shape = (from: ReturnType<typeof piece>) => {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute(from.position, 3))
    geometry.setAttribute('normal', new Float32BufferAttribute(from.normal, 3))
    geometry.setIndex(from.index)
    return geometry
  }
  yield

  const paint = () => matte('#cbbb96', { haze: 0.82, edge: 0.32, grain: [9, 0.3] })
  const [material, further] = [paint(), paint()]
  const group = new Group()
  const farBalls = used.filter((n) => !isNear(n.at)).map((n) => ballAt(n.at, n.radius * 1.03))
  group.add(new Mesh(shape(inFront), material), new Mesh(shape(others), further), new Mesh(far.build(), further), many(new IcosahedronGeometry(1, 2), further, farBalls))
  return { name: 'bone', group, unit: MM, size: 13 * MM, fades: [
      { material, stops: [[0.75, 0], [0.52, 1], [2e-4, 1], [1.05e-4, 0]] },
      { material: further, stops: [[0.75, 0], [0.52, 1], [8e-4, 1], [5e-4, 0]] },
    ] }
}
