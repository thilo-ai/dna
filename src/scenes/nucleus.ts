// Scale 5, micrometres: the nucleus and a small part of the chromatin in it.
import { BackSide, CatmullRomCurve3, Group, Mesh, SphereGeometry, TubeGeometry, Vector3 } from 'three'
import { NUCLEUS_CENTRE } from '../path.ts'
import { FIBRE, NUCLEUS, UM } from '../sizes.ts'
import { dark, flat, random, type Scene } from './kit.ts'

export function nucleus(): Scene {
  const rand = random(5)
  const radius = NUCLEUS / 2
  const R = radius / UM
  const centre = NUCLEUS_CENTRE.clone().divideScalar(UM)
  const front = flat('#6a63c4')
  const inside = dark('#0e0c1b', BackSide)
  const geometry = new SphereGeometry(R, 96, 64)
  const group = new Group()
  const wall = new Mesh(geometry, front)
  wall.position.copy(centre)
  wall.renderOrder = 6
  const back = new Mesh(geometry, inside)
  back.position.copy(centre)
  group.add(wall, back)

  // 46 threads, one per chromosome, each wandering around its own part of the nucleus.
  const colors = ['#8f8be8', '#6fa8dc', '#b58ae0', '#72c0b8']
  const threads = colors.map((c) => flat(c))
  const toCamera = new Vector3(0, 0, 1)
  for (let c = 0; c < 46; c++) {
    const direction = new Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize()
    const home = direction.multiplyScalar(R * 0.88 * Math.cbrt(rand() * 0.9 + 0.1)).add(centre)
    const at = home.clone()
    const heading = new Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize()
    const points: Vector3[] = []
    const step = 0.13
    for (let i = 0; i < 560; i++) {
      heading.add(new Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).multiplyScalar(1.5))
      heading.addScaledVector(home.clone().sub(at), 0.24)
      const out = at.clone().sub(centre)
      if (out.length() > R - 0.22) heading.addScaledVector(out.normalize(), -1.6)
      // Stay clear of the end of the journey and of the way there, which runs along x and comes from +z.
      const near = new Vector3(Math.min(Math.max(at.x, -0.2), 1.25), 0, 0)
      const off = at.clone().sub(near)
      if (off.length() < 0.75) heading.addScaledVector(off.normalize(), 2.2)
      const side = at.clone().addScaledVector(toCamera, -at.z)
      if (at.z > 0 && side.length() < 0.45 + 0.2 * at.z) heading.addScaledVector(side.normalize(), 1.8)
      heading.normalize()
      at.addScaledVector(heading, step)
      const free = at.clone().sub(new Vector3(Math.min(Math.max(at.x, -0.2), 1.25), 0, 0)).length() > 0.48
      if (free && at.distanceTo(centre) < R - 0.06) points.push(at.clone())
      else {
        // Cut the thread rather than let it cross the free space.
        if (points.length > 6) addThread(points, c)
        points.length = 0
      }
    }
    if (points.length > 6) addThread(points, c)
  }
  function addThread(points: Vector3[], c: number) {
    const curve = new CatmullRomCurve3(points.map((p) => p.clone()))
    group.add(new Mesh(new TubeGeometry(curve, points.length * 2, FIBRE / UM / 2, 5), threads[c % threads.length]))
  }
  return {
    name: 'nucleus',
    group,
    unit: UM,
    size: NUCLEUS,
    cover: front,
    wall: { centre: NUCLEUS_CENTRE, radius },
    fades: [
      { material: front, stops: [[3e-5, 1], [1.56e-5, 0.3], [7.5e-6, 0]] },
      ...threads.map((material) => ({ material, stops: [[1.2e-6, 1], [2.6e-7, 0.5], [6e-8, 0.35], [1.4e-8, 0]] as [number, number][] })),
    ],
  }
}
