// Scale 4, micrometres: the cell that will become a red blood cell.
import { BackSide, Group, Mesh, SphereGeometry, Vector3 } from 'three'
import { NUCLEUS_CENTRE } from '../path.ts'
import { CELL, NUCLEUS_OFFSET, UM } from '../sizes.ts'
import { dark, flat, type Scene } from './kit.ts'

export const CELL_CENTRE = NUCLEUS_CENTRE.clone().addScaledVector(new Vector3(0.75, -0.55, -0.35).normalize(), NUCLEUS_OFFSET)

export function cell(): Scene {
  const radius = CELL / 2
  const front = flat('#d9605a')
  const inside = dark('#2a1013', BackSide)
  const geometry = new SphereGeometry(radius / UM, 96, 64)
  const group = new Group()
  const skin = new Mesh(geometry, front)
  skin.renderOrder = 8
  group.add(skin, new Mesh(geometry, inside))
  group.position.copy(CELL_CENTRE).divideScalar(UM)
  const holder = new Group().add(group)
  return {
    name: 'cell',
    group: holder,
    unit: UM,
    size: CELL,
    cover: front,
    wall: { centre: CELL_CENTRE, radius },
    fades: [{ material: front, stops: [[7.8e-5, 1], [3.5e-5, 0.42], [1.95e-5, 0.12], [1.35e-5, 0]] }],
  }
}
