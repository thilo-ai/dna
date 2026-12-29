// Scale 9, nanometres: every measured atom of one A–T pair, A5 and T20 of 1BNA. The journey ends here.
import { Group, SphereGeometry, Vector3 } from 'three'
import { PAIR } from '../dna.ts'
import { NM, VAN_DER_WAALS } from '../sizes.ts'
import type { Element } from '../structures.ts'
import { ballAt, many, sticks, type Making } from './kit.ts'
import { matte } from '../look.ts'

/** The balls are smaller than the atoms, so that the bonds can be seen. */
export const SHRINK = 0.32
export const BOND_RADIUS = 0.018
const COLORS: Record<Element, string> = { C: '#7d828c', N: '#5b82e6', O: '#e0584f', P: '#e79a45' }

export function* pair(): Making {
  yield
  const at = PAIR.atoms.map((a) => a.at)
  const group = new Group().add(
    many(
      new SphereGeometry(1, 40, 28),
      matte('#ffffff'),
      PAIR.atoms.map((a) => ballAt(a.at, (VAN_DER_WAALS[a.element] / NM) * SHRINK)),
      PAIR.atoms.map((a) => COLORS[a.element]),
    ),
    sticks(PAIR.bonds.map(([a, b]) => [at[a], at[b]]), BOND_RADIUS, matte('#b9bdc6'), 14),
  )
  // Hydrogen bonds: a row of short tubes.
  const dashes: [Vector3, Vector3][] = []
  for (const [a, b] of PAIR.hydrogenBonds) {
    const start = at[a].clone().lerp(at[b], 0.2)
    const end = at[b].clone().lerp(at[a], 0.2)
    for (let i = 0; i < 5; i++) dashes.push([start.clone().lerp(end, i / 5 + 0.04), start.clone().lerp(end, i / 5 + 0.14)])
  }
  group.add(sticks(dashes, 0.007, matte('#f4d35e', { edge: 0.2, rim: 0.8 }), 10))
  return { name: 'pair', group, unit: NM, size: 2 * NM, fades: [] }
}
