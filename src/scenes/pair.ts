// Scale 9, ångströms: the atoms of one ordinary A–T pair. The journey ends here.
import { Group, Matrix4, SphereGeometry, Vector3 } from 'three'
import { PAIR, TARGET_ALONG, TARGET_OUT, type Element } from '../dna.ts'
import { ANGSTROM } from '../sizes.ts'
import { ballAt, many, sticks, type Making } from './kit.ts'
import { matte } from '../look.ts'

/** Van der Waals radii in ångströms, Bondi 1964. */
export const RADII: Record<Element, number> = { H: 1.2, C: 1.7, N: 1.55, O: 1.52 }
export const SHRINK = 0.27
export const COLORS: Record<Element, string> = { H: '#ece9e2', C: '#7d828c', N: '#5b82e6', O: '#e0584f' }

export function* pair(): Making {
  yield
  const at = PAIR.atoms.map((a) => new Vector3(...a.at))
  const inner = new Group()
  inner.add(
    many(
      new SphereGeometry(1, 40, 28),
      matte('#ffffff'),
      at.map((p, i) => ballAt(p, RADII[PAIR.atoms[i].element] * SHRINK)),
      PAIR.atoms.map((a) => COLORS[a.element]),
    ),
    sticks(PAIR.bonds.map(([a, b]) => [at[a], at[b]]), 0.13, matte('#b9bdc6'), 14),
  )
  // Hydrogen bonds: a row of short tubes.
  const dashes: [Vector3, Vector3][] = []
  for (const [a, b] of PAIR.hydrogenBonds) {
    const start = at[a].clone().lerp(at[b], 0.24)
    const end = at[b].clone().lerp(at[a], 0.26)
    for (let i = 0; i < 4; i++) dashes.push([start.clone().lerp(end, i / 4 + 0.05), start.clone().lerp(end, i / 4 + 0.17)])
  }
  inner.add(sticks(dashes, 0.07, matte('#f4d35e', { edge: 0.2, rim: 0.8 }), 10))
  const z = TARGET_ALONG
  const x = TARGET_OUT.clone().addScaledVector(z, -TARGET_OUT.dot(z)).normalize()
  inner.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(x, z.clone().cross(x), z))
  const group = new Group().add(inner)
  return { name: 'pair', group, unit: ANGSTROM, size: 12 * ANGSTROM, fades: [] }
}
