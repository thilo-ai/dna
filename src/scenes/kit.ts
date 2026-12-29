import {
  BufferGeometry, Color, CylinderGeometry, Float32BufferAttribute, FrontSide, Group, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial,
  MeshLambertMaterial, Quaternion, Vector3, type Material, type Side,
} from 'three'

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
  /** While this is solid and the camera is outside, everything smaller is hidden behind it. */
  cover?: Material
  fades: Fade[]
}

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

export const flat = (color: string, side: Side = FrontSide) => new MeshLambertMaterial({ color, side })
/** For walls seen from inside: no light, so the background stays dark and even. */
export const dark = (color: string, side: Side) => new MeshBasicMaterial({ color, side })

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

export interface Ring {
  at: [number, number, number]
  /** Half the width (x) and half the depth (z). */
  half: [number, number]
}

/** A tube whose width changes along its length. */
export function tapered(rings: Ring[], material: Material, sides = 28): Mesh {
  const position: number[] = []
  const index: number[] = []
  rings.forEach(({ at, half }, r) => {
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * 2 * Math.PI
      position.push(at[0] + half[0] * Math.sin(a), at[1], at[2] + half[1] * Math.cos(a))
      if (r === 0) continue
      const j = (i + 1) % sides
      const [p, q, s, t] = [(r - 1) * sides + i, (r - 1) * sides + j, r * sides + i, r * sides + j]
      index.push(p, q, s, q, t, s)
    }
  })
  for (const [ring, order] of [[0, -1], [rings.length - 1, 1]] as const) {
    const centre = position.length / 3
    position.push(...rings[ring].at)
    for (let i = 0; i < sides; i++) {
      const a = ring * sides + i
      const b = ring * sides + ((i + 1) % sides)
      index.push(centre, ...(order > 0 ? [a, b] : [b, a]))
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(position, 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return new Mesh(geometry, material)
}
