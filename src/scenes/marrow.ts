// Scale 3, micrometres: one gap in the bone, filled with marrow cells and opened towards the camera.
import {
  BackSide, CircleGeometry, Group, LatheGeometry, Matrix4, Mesh, PlaneGeometry, Quaternion, Vector2, Vector3, type BufferGeometry, type Material,
} from 'three'
import { glow, inner, matte } from '../look.ts'
import { viewAt } from '../path.ts'
import { CELL, FAT_CELL, NUCLEUS, RED_CELL, RED_CELL_THICKNESS, STRUT_GAP, UM } from '../sizes.ts'
import { CELL_CENTRE } from './cell.ts'
import { ballAt, joined, many, measure, noise, pebble, PHONE, random, surface, uneven, type Making } from './kit.ts'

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

/** The way of the camera through the marrow, also for tall screens, where it stays further back. */
function wayOfCamera(): Vector3[] {
  const eyes: Vector3[] = []
  for (const back of [1, 1.6, 2.5])
    for (let t = 2.2; t <= 5.2; t += 0.1) {
      const view = viewAt(t)
      eyes.push(view.look.clone().addScaledVector(view.from, view.distance * back).divideScalar(UM))
    }
  return eyes
}

/** A red blood cell: a disc that is thinner in the middle. */
function disc(n: number, around: number): BufferGeometry {
  const half = (r: number) => Math.sqrt(1 - r * r) * (0.207 + 2.003 * r * r - 1.123 * r ** 4)
  const profile: Vector2[] = []
  let thickest = 0
  for (let i = 0; i <= 90; i++) thickest = Math.max(thickest, half(Math.sin((i / 90) * (Math.PI / 2))))
  const y = RED_CELL_THICKNESS / UM / 2 / thickest
  for (let i = 0; i <= n; i++) {
    const r = Math.sin((i / n) * (Math.PI / 2))
    profile.push(new Vector2((r * RED_CELL) / UM / 2, -half(Math.min(r, 1)) * y))
  }
  for (let i = n - 1; i >= 0; i--) profile.push(new Vector2(profile[i].x, -profile[i].y))
  return new LatheGeometry(profile, around)
}

/** Half the width of the macrophage's body in micrometres, without its arms. Drawn by eye. */
const MACROPHAGE = 12
const MACROPHAGE_COLOR = '#9ec4b4'
/** From the cell we fly to towards the macrophage it leans on: to the side and a little behind, out of the camera's way. */
const TO_MACROPHAGE = new Vector3(0.86, -0.42, -0.28).normalize()

/** The smaller of two distances, rounded off where they are close: two shapes melt into one. */
const melt = (a: number, b: number, soft: number) => {
  const h = Math.max(soft - Math.abs(a - b), 0) / soft
  return Math.min(a, b) - (h * h * soft) / 4
}

/**
 * A macrophage: a large soft cell whose arms reach out between the young cells around it. Where a cell lies against it,
 * it gives way, so every cell sits in a hollow of its own.
 */
function* macrophage(at: Vector3, cells: Vector3[], cellR: number, arms: Vector3[]): Generator<void, BufferGeometry, void> {
  const length = MACROPHAGE + 1.75 * cellR
  const field = (x: number, y: number, z: number) => {
    const [px, py, pz] = [x - at.x, y - at.y, z - at.z]
    let d = Math.sqrt(px * px + py * py + pz * pz) - MACROPHAGE * (0.93 + 0.14 * noise(x * 0.11 + 7, y * 0.11, z * 0.11 + 3))
    for (const way of arms) {
      const t = Math.min(length, Math.max(0, px * way.x + py * way.y + pz * way.z))
      const [ax, ay, az] = [px - way.x * t, py - way.y * t, pz - way.z * t]
      d = melt(d, Math.sqrt(ax * ax + ay * ay + az * az) - (3.4 - 2.1 * (t / length)), 4)
    }
    for (const c of cells) {
      const [cx, cy, cz] = [x - c.x, y - c.y, z - c.z]
      d = -melt(-d, Math.sqrt(cx * cx + cy * cy + cz * cz) - cellR - 0.25, 1.1)
    }
    return d
  }
  const reach = length + 3
  const grid = yield* measure(field, [at.x - reach, at.y - reach, at.z - reach], [at.x + reach, at.y + reach, at.z + reach], PHONE ? 1.1 : 0.7, 3)
  return yield* surface(grid, 0, -1)
}

export function* marrow(): Making {
  const rand = random(21)
  const gap = STRUT_GAP / UM / 2
  const cellR = CELL / UM / 2
  const fatR = FAT_CELL / UM / 2
  const redR = RED_CELL / UM / 2
  const target = CELL_CENTRE.clone().divideScalar(UM)
  const pack = new Pack()
  pack.add({ at: target, radius: cellR + 0.3 })
  const eyes = wayOfCamera()
  const step = new Vector3()

  // An island: young red cells grow around a macrophage. The cell we fly to is one of them and lies against it. Seven stand
  // in a ring that the camera sees from the front, six more behind it. The side towards the camera stays open.
  const outwards = TO_MACROPHAGE.clone().negate()
  const front = new Vector3(0, 0, 1).addScaledVector(outwards, -outwards.z).normalize()
  const across = new Vector3().crossVectors(front, outwards)
  const ring = MACROPHAGE + 0.85 * cellR
  const home = target.clone().addScaledVector(TO_MACROPHAGE, ring)
  const wayAt = (around: number, behind: number) =>
    new Vector3()
      .addScaledVector(outwards, Math.cos(around) * Math.cos(behind))
      .addScaledVector(across, Math.sin(around) * Math.cos(behind))
      .addScaledVector(front, -Math.sin(behind))
  const turn7 = (2 * Math.PI) / 7
  const island = [
    ...[1, 2, 3, 4, 5, 6].map((i) => wayAt(i * turn7, 0)),
    ...[0, 1, 2, 3, 4].map((i) => wayAt(((i + 0.5) * 2 * Math.PI) / 5, Math.PI / 4)),
    wayAt(0, Math.PI / 2),
  ].map((way) => home.clone().addScaledVector(way, ring))
  /** The macrophage's arms reach out through the gaps of the ring. */
  const arms = [0, 1, 2, 3, 4, 5, 6].map((i) => wayAt((i + 0.5) * turn7, 0.1))
  pack.add({ at: home, radius: MACROPHAGE })
  for (const at of island) pack.add({ at, radius: cellR })

  /** Nothing may touch the camera or stand between it and the cell it flies to, or in front of the island. */
  const clear = (at: Vector3, radius: number) =>
    eyes.every((eye) => {
      const off = (to: Vector3) => {
        step.subVectors(to, eye)
        const k = Math.min(1, Math.max(0, ((at.x - eye.x) * step.x + (at.y - eye.y) * step.y + (at.z - eye.z) * step.z) / step.lengthSq()))
        return [at.distanceTo(step.multiplyScalar(k).add(eye)), k]
      }
      const [toCell, k] = off(target)
      const [toIsland, j] = off(home)
      return toCell > radius + 3 + (cellR + 1) * k && toIsland > radius + 3 + (ring + cellR) * j
    })
  const place = (at: Vector3, radius: number, found: Vector3[]) => {
    if (at.length() > gap - radius || !pack.fits({ at, radius }) || !clear(at, radius)) return
    pack.add({ at, radius })
    found.push(at)
  }

  const fat: Vector3[] = []
  const cells: Vector3[] = [...island]
  const red: Vector3[] = []
  // Loose cells in front, in layers with space between them. The near layers pass quickly, the far ones slowly.
  for (const z of [16, 34, 58, 88, 124, 165, 210]) {
    const around = (reach: number) => {
      const a = rand() * 2 * Math.PI
      const r = 10 + reach * Math.sqrt(rand())
      return new Vector3(r * Math.cos(a), r * Math.sin(a), z + (rand() - 0.5) * 11)
    }
    for (let i = 0; i < (PHONE ? 2 : 3); i++) if (z > 50) place(around(110), fatR, fat)
    for (let i = 0; i < (PHONE ? 9 : 16); i++) place(around(26 + z * 0.4), cellR, cells)
    for (let i = 0; i < (PHONE ? 10 : 18); i++) place(around(26 + z * 0.4), redR, red)
  }
  // Behind and around them the marrow is packed; the opening is a wide funnel.
  function* fill(tries: number, wanted: number, radius: number, found: Vector3[]) {
    const goal = found.length + wanted
    for (let i = 0; i < tries && found.length < goal; i++) {
      if (i % 400 === 0) yield
      const at = new Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).multiplyScalar(2 * gap)
      const side = Math.hypot(at.x, at.y) - radius
      if (at.z + radius > -42 && side < 30 + 0.55 * (at.z + 42)) continue
      // Large pale fat cells straight behind the cell would hide its outline.
      if (radius === fatR && side < 12) continue
      place(at, radius, found)
    }
  }
  yield* fill(2500, 170, fatR, fat)
  yield* fill(PHONE ? 20000 : 45000, PHONE ? 2400 : 4200, cellR, cells)
  yield* fill(PHONE ? 12000 : 30000, PHONE ? 1300 : 2600, redR, red)

  // The camera always comes from +z, so sorting once is enough for the see-through parts.
  for (const list of [fat, cells, red]) list.sort((a, b) => a.z - b.z)

  /** How deep a place lies under the surface of the marrow that the camera can see. */
  const depthOf = (p: Vector3) => {
    const side = Math.hypot(p.x, p.y)
    const funnel = p.z > -42 ? (side - 30 - 0.55 * (p.z + 42)) * 0.88 : Math.hypot(Math.max(0, side - 30), p.z + 42)
    return p.z > 0 ? Math.min(funnel, gap - p.length()) : funnel
  }
  const DEEPEST = PHONE ? 52 : 70 // Below this nothing is seen any more.

  const materials: Material[] = []
  const haze = 0.58
  const keep = <M extends Material>(m: M) => {
    materials.push(m)
    return m
  }
  const group = new Group()
  /** Every cell is turned and stretched a little differently, so a few uneven shapes are enough. */
  const placed = (p: Vector3, radius: number) => {
    const turn = new Quaternion(rand() - 0.5, rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize()
    return new Matrix4().compose(p, turn, new Vector3(1 - 0.1 * rand(), 1 - 0.1 * rand(), 1 - 0.1 * rand()).multiplyScalar(radius))
  }

  // Fat cells: soft, pale cream, and clear enough to see what lies behind them.
  const square = new PlaneGeometry(2, 2)
  const cream = keep(matte('#fff1cf', { haze: 0.5, glass: 0.1, edge: 0.08, rim: 0.35, ball: 0.1 }))
  const fatCells = many(square, cream, fat.filter((p) => depthOf(p) < DEEPEST).map((p) => ballAt(p, fatR)))
  fatCells.renderOrder = 4
  group.add(fatCells)
  yield

  // Young blood cells. Close to the camera some are cut open like the one we fly to.
  const colors = ['#a56cb4', '#c0607d', '#837dc6', '#cc7887', '#955fa3']
  const colorOf = new Map(cells.map((p) => [p, colors[Math.floor(rand() * colors.length)]]))
  const near = cells.filter((p) => p.length() < 62 || (p.z > 0 && Math.hypot(p.x, p.y) < 34 + p.z * 0.4))
  const isNear = new Set(near)
  const cutOnes = near.filter(() => rand() < (PHONE ? 0.25 : 0.5))
  const isCut = new Set(cutOnes)
  const paint = (list: Vector3[]) => list.map((p) => colorOf.get(p)!)
  const far = cells.filter((p) => !isNear.has(p) && depthOf(p) < DEEPEST)
  const closed = near.filter((p) => !isCut.has(p))
  // Those further away are flat squares that show a round ball: smooth at every size, and very light to draw.
  const farSkin = keep(matte('#ffffff', { haze, edge: 0.3, ball: 0.3 }))
  group.add(many(square, farSkin, far.map((p) => ballAt(p, cellR)), paint(far)))
  const nearSkin = keep(matte('#ffffff', { haze, grain: [3.2, 0.22] }))
  for (const shape of [0, 1, 2]) {
    const some = closed.filter((_, i) => i % 3 === shape)
    group.add(many(pebble(PHONE ? 9 : 13, shape), nearSkin, some.map((p) => placed(p, cellR)), paint(some)))
    yield
  }
  const corner = new Vector3(1, 1, 1).normalize()
  const opened = cutOnes.map((p) => {
    const towards = new Vector3(rand() - 0.5, rand() - 0.3, 1.1).normalize()
    const turn = new Quaternion().setFromUnitVectors(corner, towards)
    turn.multiply(new Quaternion().setFromAxisAngle(corner, rand() * 2 * Math.PI))
    return new Matrix4().compose(p, turn, new Vector3(cellR, cellR, cellR))
  })
  const quarter = () => new CircleGeometry(1, 24, 0, Math.PI / 2)
  const faces = uneven(joined([quarter(), quarter().rotateY(-Math.PI / 2), quarter().rotateX(Math.PI / 2)]), 8, 0.24)
  const nucleusR = NUCLEUS / CELL
  const shell = pebble(PHONE ? 9 : 13, 8, 0.24)
  const outside = '-min(min(p.x, p.y), p.z)'
  group.add(
    many(shell, keep(matte('#ffffff', { haze, cut: outside, edge: 0.6 })), opened, paint(cutOnes)),
    many(shell, keep(inner('#4a2836', { haze, side: BackSide, cut: outside })), opened),
    many(faces, keep(matte('#e2b3ab', { haze, side: 2, edge: 0, grain: [5, 0.4], shade: `0.5 + 0.5 * smoothstep(${nucleusR.toFixed(3)}, 0.95, length(p - 0.12))` })), opened),
    many(pebble(8, 6, 0.2).scale(nucleusR, nucleusR, nucleusR).translate(0.12, 0.12, 0.12), keep(matte('#6f63ad', { haze, grain: [6, 0.5] })), opened),
  )

  yield
  const eater = new Mesh(yield* macrophage(home, [target, ...island], cellR, arms), keep(matte(MACROPHAGE_COLOR, { haze, edge: 0.45, grain: [1.6, 0.28] })))
  group.add(eater)

  const blood = keep(matte('#bf4740', { haze }))
  const isClose = (p: Vector3) => p.length() < 75 || (p.z > 0 && Math.hypot(p.x, p.y) < 40 + p.z * 0.4)
  const lying = (list: Vector3[]) =>
    list.map((p) => {
      const axis = new Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize()
      return new Matrix4().compose(p, new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), axis), new Vector3(1 - 0.12 * rand(), 1, 1 - 0.12 * rand()))
    })
  group.add(many(disc(PHONE ? 9 : 14, PHONE ? 34 : 48), blood, lying(red.filter(isClose))), many(disc(PHONE ? 5 : 6, PHONE ? 24 : 36), blood, lying(red.filter((p) => !isClose(p) && depthOf(p) < 45))))
  const light = glow('#ff8f6b', new Vector3(target.x, target.y, target.z - 4), 34)
  group.add(light)
  return {
    name: 'marrow',
    group,
    unit: UM,
    size: STRUT_GAP,
    fades: [
      ...materials.map((material) => ({ material, stops: [[0.03, 0], [0.018, 1], [1.6e-5, 1], [8.5e-6, 0]] as [number, number][] })),
      { material: light.material, stops: [[2e-3, 0], [6e-4, 0.6], [3e-5, 0.35], [1.4e-5, 0]] },
    ],
  }
}
