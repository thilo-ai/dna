import {
  BufferGeometry, Color, CylinderGeometry, Float32BufferAttribute, Group, IcosahedronGeometry, InstancedMesh, Matrix4, Quaternion,
  SphereGeometry, Vector3, type Material,
} from 'three'
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/** One scale of the journey. Its geometry is in its own unit, around the A–T pair at (0, 0, 0). */
export interface Scene {
  name: string
  group: Group
  /** Metres per unit. */
  unit: number
  /** Rough size in metres; the scene is left out while it is smaller than a pixel. */
  size: number
  /** When the camera is inside this ball (metres), its wall hides every larger scene. */
  wall?: { centre: Vector3; radius: number }
  fades: Fade[]
}

/** Scenes are built in small slices: every `yield` is a chance to draw a picture in between. */
export type Making = Generator<void, Scene, void>

/** Builds a scene in one go. */
export function finish<T>(making: Generator<void, T, void>): T {
  for (;;) {
    const { done, value } = making.next()
    if (done) return value as T
  }
}

/** Phones get slightly simpler shapes; on their small screens the difference cannot be seen. */
export const PHONE = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches

export interface Fade {
  material: Material
  /** Pairs of camera distance in metres and opacity, from far to near. */
  stops: [number, number][]
}

export function opacityAt(stops: [number, number][], distance: number): number {
  if (distance >= stops[0][0]) return stops[0][1]
  for (let i = 1; i < stops.length; i++) {
    const [near, end] = stops[i]
    const [far, start] = stops[i - 1]
    if (distance >= near) return start + ((end - start) * Math.log(far / distance)) / Math.log(far / near)
  }
  return stops[stops.length - 1][1]
}

/** Fixed pseudo-random numbers, so everybody sees the same journey. */
export function random(seed: number): () => number {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const Y = new Vector3(0, 1, 0)

/** Matrix that stretches a tube of radius 1 and height 1 between two points. */
export function between(a: Vector3, b: Vector3, radius: number): Matrix4 {
  const along = b.clone().sub(a)
  const length = along.length()
  return new Matrix4().compose(
    a.clone().add(b).multiplyScalar(0.5),
    new Quaternion().setFromUnitVectors(Y, along.divideScalar(length || 1)),
    new Vector3(radius, length, radius),
  )
}

export function ballAt(at: Vector3, radius: number): Matrix4 {
  return new Matrix4().makeScale(radius, radius, radius).setPosition(at)
}

export function many(geometry: BufferGeometry, material: Material, matrices: Matrix4[], colors?: string[]): InstancedMesh {
  const mesh = new InstancedMesh(geometry, material, matrices.length)
  matrices.forEach((m, i) => mesh.setMatrixAt(i, m))
  if (colors) {
    const color = new Color()
    colors.forEach((c, i) => mesh.setColorAt(i, color.set(c)))
  }
  mesh.frustumCulled = false
  return mesh
}

const placed = new Vector3()

/** Balls with a smooth outline close to the way of the camera, and a coarse one elsewhere. */
export function balls(material: Material, matrices: Matrix4[], isNear: (at: Vector3) => boolean, detail: [number, number], colors?: string[]) {
  const near = matrices.map((m) => isNear(placed.setFromMatrixPosition(m)))
  return [true, false].map((which) =>
    many(
      new IcosahedronGeometry(1, detail[which ? 0 : 1]),
      material,
      matrices.filter((_, i) => near[i] === which),
      colors?.filter((_, i) => near[i] === which),
    ),
  )
}

/** Straight tubes between pairs of points. */
export function sticks(pairs: [Vector3, Vector3][], radius: number, material: Material, sides = 6): InstancedMesh {
  return many(new CylinderGeometry(1, 1, 1, sides, 1, true), material, pairs.map(([a, b]) => between(a, b, radius)))
}

/** A ball (power 2) or a soft-cornered block (higher powers). */
export function block(at: [number, number, number], half: [number, number, number], power = 2, turn = 0): BufferGeometry {
  const geometry = new SphereGeometry(1, 36, 24)
  if (power !== 2) {
    const p = geometry.getAttribute('position')
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]
      const size = (Math.abs(x) ** power + Math.abs(y) ** power + Math.abs(z) ** power) ** (1 / power)
      const normal = new Vector3(Math.sign(x) * Math.abs(x / size) ** (power - 1), Math.sign(y) * Math.abs(y / size) ** (power - 1), Math.sign(z) * Math.abs(z / size) ** (power - 1))
      p.setXYZ(i, x / size, y / size, z / size)
      geometry.getAttribute('normal').setXYZ(i, ...normal.normalize().toArray())
    }
  }
  return geometry.scale(...half).rotateX(turn).translate(...at)
}

/** One geometry from many, in the same coordinates, so that one cut goes through all of them. */
export function joined(parts: BufferGeometry[]): BufferGeometry {
  for (const p of parts) p.deleteAttribute('uv')
  return mergeGeometries(parts)
}

/** Thin tubes whose width and colour change from point to point, all in one geometry. */
export class Threads {
  private position: number[] = []
  private normal: number[] = []
  private color: number[] = []
  private index: number[] = []
  add(points: Vector3[], radii: number[], colors: Color[], sides = 4) {
    finish(this.grow(points, (i) => radii[i], (i) => colors[i], sides))
  }
  /** The same for very long threads, with pauses on the way. */
  *grow(points: Vector3[], radius: (i: number) => number, color: (i: number) => Color, sides: number): Generator<void, void, void> {
    const along = new Vector3()
    const x = new Vector3(0.36, 0.48, 0.8)
    const y = new Vector3()
    const n = new Vector3()
    for (const [i, p] of points.entries()) {
      if (i % 400 === 399) yield
      along.subVectors(points[Math.min(i + 1, points.length - 1)], points[Math.max(i - 1, 0)]).normalize()
      x.addScaledVector(along, -x.dot(along)).normalize()
      y.crossVectors(along, x)
      const start = this.position.length / 3
      const r = radius(i)
      const c = color(i)
      for (let s = 0; s < sides; s++) {
        const a = (s / sides) * 2 * Math.PI
        n.set(0, 0, 0).addScaledVector(x, Math.cos(a)).addScaledVector(y, Math.sin(a))
        this.position.push(p.x + n.x * r, p.y + n.y * r, p.z + n.z * r)
        this.normal.push(n.x, n.y, n.z)
        this.color.push(c.r, c.g, c.b)
        if (i === 0) continue
        const [b, d] = [start + s, start + ((s + 1) % sides)]
        this.index.push(b - sides, d - sides, b, d - sides, d, b)
      }
    }
  }
  build(): BufferGeometry {
    return finish(this.built())
  }
  *built(): Generator<void, BufferGeometry, void> {
    const geometry = new BufferGeometry()
    for (const name of ['position', 'normal', 'color'] as const) {
      geometry.setAttribute(name, new Float32BufferAttribute(this[name], 3))
      yield
    }
    geometry.setIndex(this.index)
    return geometry
  }
}

const lattice = (x: number, y: number, z: number) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177)
  h = Math.imul(h ^ (h >>> 13), 1103515245)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

/** Soft fixed noise from 0 to 1, mostly near 0.5. One unit is about the size of one hill. */
export function noise(x: number, y: number, z: number): number {
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)]
  const ease = (t: number) => t * t * (3 - 2 * t)
  const [u, v, w] = [ease(x - i), ease(y - j), ease(z - k)]
  const row = (b: number, c: number) => lattice(i, j + b, k + c) * (1 - u) + lattice(i + 1, j + b, k + c) * u
  return (row(0, 0) * (1 - v) + row(1, 0) * v) * (1 - w) + (row(0, 1) * (1 - v) + row(1, 1) * v) * w
}

/** Makes a shape around (0, 0, 0) slightly uneven. The same seed changes every shape in the same way, so cut faces still fit. */
export function uneven(geometry: BufferGeometry, seed: number, amount: number): BufferGeometry {
  const p = geometry.getAttribute('position')
  const v = new Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    const length = v.length()
    if (length < 1e-6) continue
    const [x, y, z] = [v.x / length, v.y / length, v.z / length]
    const hill = noise(x * 1.25 + seed * 7.3, y * 1.25 + 11, z * 1.25 + 5) * 0.75 + noise(x * 2.7 + seed * 3.1, y * 2.7, z * 2.7 + 19) * 0.25
    v.multiplyScalar(1 + amount * (hill - 0.5))
    p.setXYZ(i, v.x, v.y, v.z)
  }
  return geometry
}

/** A round but slightly uneven ball of radius 1, like a living cell. */
export function pebble(detail: number, seed: number, amount = 0.32): BufferGeometry {
  const ball = new IcosahedronGeometry(1, detail)
  ball.deleteAttribute('uv')
  ball.deleteAttribute('normal')
  const geometry = uneven(mergeVertices(ball, 1e-4), seed, amount)
  geometry.computeVertexNormals()
  return geometry
}

type Triple = [number, number, number]

/** Values of a field on a regular grid. */
export interface Grid {
  low: Triple
  step: number
  size: Triple
  values: Float32Array
}

/**
 * Measures a field on a grid. With `band`, the field must be a distance: then whole blocks that are further
 * than `band` from the surface are skipped. With `even`, both sides (x and -x) are the same and only one is measured.
 */
export function* measure(field: (x: number, y: number, z: number) => number, low: Triple, high: Triple, step: number, band = Infinity, even = false): Generator<void, Grid, void> {
  const size = [0, 1, 2].map((c) => Math.ceil((high[c] - low[c]) / step) + 1) as Triple
  if (even) low = [(-(size[0] - 1) / 2) * step, low[1], low[2]]
  const [nx, ny, nz] = size
  const first = even ? Math.floor(nx / 2) : 0
  const values = new Float32Array(nx * ny * nz)
  const block = 6
  const reach = (block / 2) * step * Math.sqrt(3) * 1.3 + band
  for (let k = 0; k < nz; k += block) {
    for (let j = 0; j < ny; j += block)
      for (let i = first; i < nx; i += block) {
        const half = (block - 1) / 2
        const middle = band === Infinity ? 0 : field(low[0] + (i + half) * step, low[1] + (j + half) * step, low[2] + (k + half) * step)
        const skip = Math.abs(middle) > reach
        for (let c = k; c < Math.min(nz, k + block); c++)
          for (let b = j; b < Math.min(ny, j + block); b++)
            for (let a = i; a < Math.min(nx, i + block); a++)
              values[a + nx * (b + ny * c)] = skip ? middle : field(low[0] + a * step, low[1] + b * step, low[2] + c * step)
      }
    if (even)
      for (let c = k; c < Math.min(nz, k + block); c++)
        for (let b = 0; b < ny; b++) for (let a = 0, row = nx * (b + ny * c); a < first; a++) values[row + a] = values[row + nx - 1 - a]
    yield
  }
  return { low, step, size, values }
}

/**
 * The surface where the measured field has the value `level`. `inside` is 1 when the inside is above the level and
 * -1 when it is below. `keep` leaves out parts by their place.
 */
export function* surface({ low, step, size, values }: Grid, level = 0, inside: 1 | -1 = 1, keep?: (x: number, y: number, z: number) => boolean): Generator<void, BufferGeometry, void> {
  const [nx, ny, nz] = size
  const strides = [1, nx, nx * ny]
  const corners = Array.from({ length: 8 }, (_, c) => [c & 1, (c >> 1) & 1, c >> 2])
  const offsets = corners.map(([a, b, c]) => a + b * nx + c * nx * ny)
  const point = new Int32Array(nx * ny * nz).fill(-1)
  const position: number[] = []
  const normal: number[] = []
  const v = new Float32Array(8)
  // One point in every small cube the surface passes, in the middle of where it crosses the edges.
  for (let k = 0; k < nz - 1; k++) {
    if (k % 6 === 5) yield
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        const at = i + nx * (j + ny * k)
        let above = 0
        for (let c = 0; c < 8; c++) {
          v[c] = (values[at + offsets[c]] - level) * inside
          if (v[c] > 0) above++
        }
        if (above === 0 || above === 8) continue
        let [x, y, z, crossings] = [0, 0, 0, 0]
        for (let c = 0; c < 8; c++)
          for (let axis = 0; axis < 3; axis++) {
            if (corners[c][axis]) continue
            const a = v[c]
            const b = v[c + (1 << axis)]
            if (a > 0 === b > 0) continue
            const t = a / (a - b)
            x += corners[c][0] + (axis === 0 ? t : 0)
            y += corners[c][1] + (axis === 1 ? t : 0)
            z += corners[c][2] + (axis === 2 ? t : 0)
            crossings++
          }
        x /= crossings
        y /= crossings
        z /= crossings
        const [px, py, pz] = [low[0] + (i + x) * step, low[1] + (j + y) * step, low[2] + (k + z) * step]
        if (keep && !keep(px, py, pz)) continue
        point[at] = position.length / 3
        position.push(px, py, pz)
        // The slope of the field in this small cube is the direction of the surface.
        const gx = ((v[1] - v[0]) * (1 - y) + (v[3] - v[2]) * y) * (1 - z) + ((v[5] - v[4]) * (1 - y) + (v[7] - v[6]) * y) * z
        const gy = ((v[2] - v[0]) * (1 - x) + (v[3] - v[1]) * x) * (1 - z) + ((v[6] - v[4]) * (1 - x) + (v[7] - v[5]) * x) * z
        const gz = ((v[4] - v[0]) * (1 - x) + (v[5] - v[1]) * x) * (1 - y) + ((v[6] - v[2]) * (1 - x) + (v[7] - v[3]) * x) * y
        const length = -(Math.sqrt(gx * gx + gy * gy + gz * gz) || 1)
        normal.push(gx / length, gy / length, gz / length)
      }
  }
  const index: number[] = []
  for (let k = 1; k < nz - 1; k++) {
    if (k % 12 === 11) yield
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const at = i + nx * (j + ny * k)
        if (point[at] < 0) continue
        const here = (values[at] - level) * inside > 0
        for (let axis = 0; axis < 3; axis++) {
          if (here === (values[at + strides[axis]] - level) * inside > 0) continue
          const [u, w] = [strides[(axis + 1) % 3], strides[(axis + 2) % 3]]
          const [a, b, c, d] = [point[at - u - w], point[at - w], point[at], point[at - u]]
          if (a < 0 || b < 0 || d < 0) continue
          if (here) index.push(a, b, c, a, c, d)
          else index.push(a, c, b, a, d, c)
        }
      }
  }
  yield
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(position, 3))
  geometry.setAttribute('normal', new Float32BufferAttribute(normal, 3))
  geometry.setIndex(index)
  return geometry
}

/** The same shape on the other side of the body. */
export function mirrored(geometry: BufferGeometry): BufferGeometry {
  const other = geometry.clone().scale(-1, 1, 1)
  const index = other.getIndex()!
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i)
    index.setX(i, index.getX(i + 1))
    index.setX(i + 1, a)
  }
  // The scale has already turned the directions of the surface over with the places.
  return other
}
