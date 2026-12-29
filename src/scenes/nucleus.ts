// Scale 5, micrometres: the nucleus with its wall cut open, and a small part of the chromatin in it.
import { BackSide, Color, Group, Matrix4, Mesh, RingGeometry, SphereGeometry, Vector3 } from 'three'
import { glow, inner, matte, vec } from '../look.ts'
import { NUCLEUS_CENTRE } from '../path.ts'
import { FIBRE, NUCLEUS, UM } from '../sizes.ts'
import { measure, noise, PHONE, random, surface, Threads, type Making } from './kit.ts'

/** Thickness of the wall in the picture. The real one is about four times thinner. */
const WALL = 0.16
const OPEN = new Vector3(0.3, 0.42, 0.86).normalize()

export function* nucleus(): Making {
  const rand = random(5)
  const radius = NUCLEUS / 2
  const R = radius / UM
  const centre = NUCLEUS_CENTRE.clone().divideScalar(UM)
  const any = () => new Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5)

  // The wall: a bowl that opens towards the camera, its rim, and a thin film where it was cut away.
  const away = 0.2 * R
  const kept = `${away.toFixed(4)} - dot(p, ${vec(OPEN)})`
  const front = matte('#7a70c0', { cut: kept, edge: 0.6 })
  const inside = inner('#2c2752', { side: BackSide, cut: kept, rim: 0.3 })
  const rim = matte('#b3abe6', { edge: 0.2 })
  const film = matte('#c9c4ff', { glass: 0.04, edge: 0.45, cut: `-(${kept})` })
  const ringGeometry = new RingGeometry(Math.sqrt((R - WALL) ** 2 - away ** 2), Math.sqrt(R ** 2 - away ** 2), 160)
  ringGeometry.applyMatrix4(new Matrix4().lookAt(OPEN, new Vector3(), new Vector3(0, 1, 0)).setPosition(OPEN.clone().multiplyScalar(away)))
  const ball = new SphereGeometry(R, PHONE ? 80 : 128, PHONE ? 60 : 96)
  const ghost = new Mesh(ball, film)
  ghost.renderOrder = 7
  const wall = new Group()
  wall.add(new Mesh(new SphereGeometry(R - WALL, 96, 64), inside), new Mesh(ringGeometry, rim), new Mesh(ball, front), ghost)
  wall.position.copy(centre)
  const light = glow('#7d6cff', centre, R * 1.05)
  const group = new Group().add(wall, light)

  const end = R - WALL - 0.05
  /** Above zero the chromatin is dense. Irregular patches that run into each other: most at the wall, fewer further in. */
  const densityAt = (x: number, y: number, z: number) => {
    // Bending the space first makes the patches ragged instead of round.
    const [a, b, c] = [noise(x * 0.8 + 9, y * 0.8, z * 0.8) - 0.5, noise(x * 0.8, y * 0.8 + 9, z * 0.8) - 0.5, noise(x * 0.8, y * 0.8, z * 0.8 + 9) - 0.5]
    const [u, v, w] = [x + 2.2 * a, y + 2.2 * b, z + 2.2 * c]
    const hills = 0.6 * noise(u * 0.62, v * 0.62, w * 0.62) + 0.28 * noise(u * 1.5 + 30, v * 1.5, w * 1.5) + 0.12 * noise(u * 3.6, v * 3.6 + 30, w * 3.6)
    const wall = Math.min(1, Math.max(0, (Math.hypot(x, y, z) - (R - 1.9)) / 1.6))
    return hills + 0.27 * wall * wall - 0.6
  }
  /** Distance to the end of the journey and the way along the chromatin, from a place relative to the centre. */
  const toWay = (x: number, y: number, z: number) => {
    const at = x + centre.x
    return Math.hypot(at - Math.min(Math.max(at, -0.2), 1.25), y + centre.y, z + centre.z)
  }
  // The patches are cut along the same plane as the wall, so their insides show.
  const reach = R + 0.1
  const grid = yield* measure(
    (x, y, z) => {
      const room = Math.min(end + 0.03 - Math.hypot(x, y, z), away - 0.03 - (x * OPEN.x + y * OPEN.y + z * OPEN.z), toWay(x, y, z) - 0.7)
      return room < -0.2 ? room : Math.min(room, densityAt(x, y, z) * 2.2)
    },
    [-reach, -reach, -reach],
    [reach, reach, reach],
    (2 * reach) / (PHONE ? 68 : 92),
  )
  const patches = yield* surface(grid)
  yield
  // Averaged over neighbours, which softens the edge of the cut.
  patches.computeVertexNormals()
  yield
  const patch = matte('#6a5fb4', { grain: [7, 0.75], edge: 0.22, rim: 0.25 })
  const mass = new Mesh(patches, patch)
  mass.position.copy(centre)
  group.add(mass)

  // 46 threads, one per chromosome, each wandering around its own part of the nucleus. They are only drawn
  // outside the patches: thin and loose in the open, thicker and more tangled at the edges of a patch.
  const loose = ['#a9d0ee', '#b9c4f4', '#9fdcd6', '#cdbdf2'].map((c) => new Color(c))
  const dense = ['#8279d6', '#8a70cc', '#7484d4', '#9474c6'].map((c) => new Color(c))
  const threads = new Threads()
  const thickest = FIBRE / UM / 2
  for (let c = 0; c < 46; c++) {
    yield
    const home = any().normalize().multiplyScalar(R * 0.88 * Math.cbrt(rand() * 0.9 + 0.1))
    const above = home.dot(OPEN) - away
    if (above > 0) home.addScaledVector(OPEN, -2 * above)
    home.add(centre)
    const at = home.clone()
    const heading = any().normalize()
    let thick = 0.5
    let points: Vector3[] = []
    let radii: number[] = []
    let colors: Color[] = []
    const finish = () => {
      if (points.length > 5) threads.add(points, radii, colors)
      points = []
      radii = []
      colors = []
    }
    for (let i = 0; i < (PHONE ? 900 : 1500); i++) {
      const out = at.clone().sub(centre)
      const density = densityAt(out.x, out.y, out.z)
      const edge = Math.min(1, Math.max(0, 1 + density / 0.09))
      heading.addScaledVector(any(), 0.5 + 1.5 * edge)
      heading.addScaledVector(home.clone().sub(at), 0.05)
      if (out.dot(OPEN) > away + 0.12) heading.addScaledVector(OPEN, -0.7)
      if (out.length() > end - 0.2) heading.addScaledVector(out.normalize(), -1.3)
      // Stay clear of the end of the journey and of the way there, which runs along x and comes from +z.
      const near = new Vector3(Math.min(Math.max(at.x, -0.2), 1.25), 0, 0)
      const off = at.clone().sub(near)
      if (off.length() < 0.75) heading.addScaledVector(off.normalize(), 2.2)
      const side = new Vector3(at.x, at.y, 0)
      if (at.z > 0 && side.length() < 0.45 + 0.2 * at.z) heading.addScaledVector(side.normalize(), 1.8)
      heading.normalize()
      at.addScaledVector(heading, 0.085 - 0.035 * edge)
      thick = Math.min(0.62 + 0.38 * edge, Math.max(0.42, thick + (rand() - 0.5) * 0.14))
      const free = at.distanceTo(new Vector3(Math.min(Math.max(at.x, -0.2), 1.25), 0, 0)) > 0.48
      if (free && density < 0.03 && at.distanceTo(centre) < end) {
        points.push(at.clone())
        radii.push(thickest * thick)
        colors.push(loose[c % 4].clone().lerp(dense[c % 4], edge * 0.85))
      } else finish() // Inside a patch, or in the free space: the thread is cut there.
    }
    finish()
  }
  yield
  const thread = matte('#ffffff', { edge: 0, rim: 0.35, vertexColors: true })
  group.add(new Mesh(threads.build(), thread))

  return {
    name: 'nucleus',
    group,
    unit: UM,
    size: NUCLEUS,
    wall: { centre: NUCLEUS_CENTRE, radius },
    fades: [
      ...[front, inside, rim].map((material) => ({ material, stops: [[2e-6, 1], [6e-7, 0]] as [number, number][] })),
      { material: film, stops: [[3e-5, 0.8], [1.2e-5, 0.6], [6e-6, 0]] },
      { material: light.material, stops: [[3e-5, 0.4], [6e-6, 0.3], [1.5e-6, 0]] },
      { material: patch, stops: [[6e-4, 0], [4e-4, 1], [3.2e-6, 1], [8e-7, 0]] },
      { material: thread, stops: [[2.4e-4, 0], [1.4e-4, 1], [1.2e-6, 1], [2.6e-7, 0.5], [6e-8, 0.35], [1.4e-8, 0]] },
    ],
  }
}
