// Scale 2, millimetres: the sponge of thin struts inside the hip bone.
import { Group, Vector3 } from 'three'
import { HIP, inBody } from '../path.ts'
import { CREST_THICKNESS, MM, STRUT_GAP, STRUT_THICKNESS } from '../sizes.ts'
import { crestCurve } from './body.ts'
import { ballAt, balls, flat, random, sticks, type Scene } from './kit.ts'

export function bone(): Scene {
  const rand = random(7)
  const spacing = (STRUT_GAP + STRUT_THICKNESS) / MM
  const radius = STRUT_THICKNESS / MM / 2
  const curve = crestCurve(1)
  // The middle line of the rim, in millimetres from the end of the journey.
  const line = curve.getPoints(160).map((p) => p.sub(HIP).divideScalar(MM)).map((p) => inBody(p.x, p.y, p.z))
  const material = flat('#e4d6b4')
  const limit = CREST_THICKNESS / MM / 2 - 0.75
  const nodes = new Map<string, Vector3>()
  const n = 15
  // The pair at the end of the journey sits in the middle of one gap, so the nodes are half a step off.
  for (let i = -n; i < n; i++)
    for (let j = -n; j < n; j++)
      for (let k = -n; k < n; k++) {
        const p = new Vector3(i + 0.5, j + 0.5, k + 0.5).multiplyScalar(spacing)
        if (p.length() > 9.2 || !line.some((q) => q.distanceTo(p) < limit)) continue
        const wobble = 0.34 * spacing
        p.add(new Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).multiplyScalar(wobble))
        nodes.set(`${i},${j},${k}`, p)
      }
  // The camera comes from +z: struts in front of the last gap are left out.
  const inTheWay = (p: Vector3) => p.z > 0.5 && Math.hypot(p.x, p.y) < 0.36 + 0.27 * p.z
  const struts: [Vector3, Vector3][] = []
  for (const [key, p] of nodes) {
    const [i, j, k] = key.split(',').map(Number)
    for (const next of [`${i + 1},${j},${k}`, `${i},${j + 1},${k}`, `${i},${j},${k + 1}`]) {
      const q = nodes.get(next)
      if (q && !inTheWay(p.clone().add(q).multiplyScalar(0.5)) && !inTheWay(p) && !inTheWay(q)) struts.push([p, q])
    }
  }
  const group = new Group()
  group.add(
    sticks(struts, radius, material, 7),
    ...balls(material, [...nodes.values()].filter((p) => !inTheWay(p)).map((p) => ballAt(p, radius * 1.02)), (p) => p.length() < 2.5, [2, 0]),
  )
  return { name: 'bone', group, unit: MM, size: 13 * MM, fades: [] }
}
