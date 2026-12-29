// Scale 3, micrometres: one gap in the bone, filled with marrow cells.
import { CylinderGeometry, Group, Matrix4, Quaternion, Vector3 } from 'three'
import { CELL, FAT_CELL, RED_CELL, RED_CELL_THICKNESS, STRUT_GAP, UM } from '../sizes.ts'
import { CELL_CENTRE } from './cell.ts'
import { ballAt, balls, flat, many, random, type Scene } from './kit.ts'

interface Ball {
  at: Vector3
  radius: number
}

/** Balls that do not touch, found by trying random places. */
class Pack {
  private grid = new Map<string, Ball[]>()
  private largest = 0
  private readonly cell = 30
  private key(x: number, y: number, z: number) {
    return `${Math.floor(x / this.cell)},${Math.floor(y / this.cell)},${Math.floor(z / this.cell)}`
  }
  fits(ball: Ball): boolean {
    const reach = Math.ceil((ball.radius + this.largest) / this.cell)
    for (let i = -reach; i <= reach; i++)
      for (let j = -reach; j <= reach; j++)
        for (let k = -reach; k <= reach; k++) {
          const near = this.grid.get(this.key(ball.at.x + i * this.cell, ball.at.y + j * this.cell, ball.at.z + k * this.cell))
          if (near?.some((b) => b.at.distanceTo(ball.at) < b.radius + ball.radius)) return false
        }
    return true
  }
  add(ball: Ball) {
    const key = this.key(ball.at.x, ball.at.y, ball.at.z)
    this.largest = Math.max(this.largest, ball.radius)
    this.grid.set(key, [...(this.grid.get(key) ?? []), ball])
  }
}

export function marrow(): Scene {
  const rand = random(21)
  const gap = STRUT_GAP / UM / 2
  const pack = new Pack()
  pack.add({ at: CELL_CENTRE.clone().divideScalar(UM), radius: CELL / UM / 2 + 0.3 })

  const fill = (tries: number, wanted: number, radius: number): Vector3[] => {
    const found: Vector3[] = []
    for (let i = 0; i < tries && found.length < wanted; i++) {
      const at = new Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).multiplyScalar(2 * gap)
      if (at.length() > gap - radius) continue
      // Keep the way of the camera free: it comes from +z.
      if (at.z > -4 && Math.hypot(at.x, at.y) < radius + 9 + at.z * 0.3) continue
      if (!pack.fits({ at, radius })) continue
      pack.add({ at, radius })
      found.push(at)
    }
    return found
  }
  const fat = fill(2500, 240, FAT_CELL / UM / 2)
  const cells = fill(60000, 5200, CELL / UM / 2)
  const red = fill(40000, 3200, RED_CELL / UM / 2)

  const colors = ['#8a5a9c', '#a4506d', '#6f6bb0', '#b8697f', '#7d4f86']
  const group = new Group()
  group.add(
    ...balls(flat('#e8c766'), fat.map((p) => ballAt(p, FAT_CELL / UM / 2)), (p) => p.length() < 110, [18, 5]),
    ...balls(
      flat('#ffffff'),
      cells.map((p) => ballAt(p, CELL / UM / 2)),
      (p) => p.length() < 70,
      [7, 1],
      cells.map(() => colors[Math.floor(rand() * colors.length)]),
    ),
    many(
      new CylinderGeometry(RED_CELL / UM / 2, RED_CELL / UM / 2, RED_CELL_THICKNESS / UM, 20),
      flat('#c8322d'),
      red.map((p) => {
        const turn = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), new Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize())
        return new Matrix4().compose(p, turn, new Vector3(1, 1, 1))
      }),
    ),
  )
  return { name: 'marrow', group, unit: UM, size: STRUT_GAP, fades: [] }
}
