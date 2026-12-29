// Scale 4, micrometres: the cell that will become a red blood cell, cut open so that its nucleus shows.
import {
  BackSide, CapsuleGeometry, CircleGeometry, Group, IcosahedronGeometry, Matrix4, Mesh, PlaneGeometry, SphereGeometry, Vector3, type Material,
} from 'three'
import { Corner, inner, matte, vec } from '../look.ts'
import { NUCLEUS_CENTRE } from '../path.ts'
import { CELL, NUCLEUS, NUCLEUS_OFFSET, UM } from '../sizes.ts'
import { ballAt, many, noise, PHONE, random, type Making } from './kit.ts'

export const CELL_CENTRE = NUCLEUS_CENTRE.clone().addScaledVector(new Vector3(0.75, -0.55, -0.35).normalize(), NUCLEUS_OFFSET)
/** Where the openings of the cell and the nucleus face: to the camera, a little from above. */
export const OPEN = new Vector3(0.14, 0.3, 0.95).normalize()

/** Mitochondria and small grains on the three cut faces. Their sizes and places are drawn by eye. */
function organelles(corner: Corner, nucleusAt: Vector3, nucleusR: number, R: number) {
  const rand = random(31)
  const thick = 0.27
  // Three shapes: half the length without the round ends, and how much it bends.
  const kinds = [{ half: 0.36, bend: 0.12 }, { half: 0.58, bend: -0.3 }, { half: 0.82, bend: 0.24 }]
  const whole: Matrix4[][] = kinds.map(() => [])
  const open: Matrix4[][] = kinds.map(() => [])
  const grains: Matrix4[] = []
  const colors: string[] = []
  corner.axes.forEach((up, i) => {
    const [right, ahead] = [corner.axes[(i + 1) % 3], corner.axes[(i + 2) % 3]]
    const on = (a: number, b: number, height = 0) => corner.at.clone().addScaledVector(right, a).addScaledVector(ahead, b).addScaledVector(up, height)
    const free = (a: number, b: number, space: number) => {
      const p = on(a, b)
      return a > space && b > space && p.length() < R - space && p.distanceTo(nucleusAt) > nucleusR + space
    }
    const taken: [number, number][] = []
    const crowded = (a: number, b: number, space: number) => taken.some(([x, y]) => Math.hypot(x - a, y - b) < space)
    for (let tries = 0, made = 0; tries < 2500 && made < 15; tries++) {
      // The long ones first, while there is room for them.
      const kind = made < 4 && tries < 900 ? 2 : made < 9 && tries < 1700 ? 1 : 0
      const { half, bend } = kinds[kind]
      const [a, b, turn] = [rand() * 2 * R, rand() * 2 * R, rand() * 2 * Math.PI]
      const spots = [-1, -0.5, 0, 0.5, 1].map((k): [number, number] => {
        const x = k * half
        const y = bend * x * x
        return [a + x * Math.cos(turn) - y * Math.sin(turn), b + x * Math.sin(turn) + y * Math.cos(turn)]
      })
      if (spots.some(([x, y]) => !free(x, y, thick + 0.1) || crowded(x, y, 2 * thick + 0.12))) continue
      taken.push(...spots)
      made++
      const x = right.clone().multiplyScalar(Math.cos(turn)).addScaledVector(ahead, Math.sin(turn))
      const isOpen = rand() < 0.45
      const place = new Matrix4().makeBasis(x, up.clone().cross(x), up).setPosition(on(a, b, isOpen ? 0.02 : 0.02 + 0.08 * rand()))
      ;(isOpen ? open : whole)[kind].push(place)
    }
    for (let tries = 0, made = 0; tries < 9000 && made < (PHONE ? 300 : 620); tries++) {
      const [a, b] = [rand() * 2 * R, rand() * 2 * R]
      const size = 0.032 + 0.06 * rand() ** 2.5
      if (!free(a, b, size + 0.04) || crowded(a, b, thick + size + 0.03)) continue
      // They gather in some places and leave others nearly free.
      if (noise(a * 0.9 + i * 20, b * 0.9, 3) < 0.25 + 0.5 * rand()) continue
      made++
      grains.push(ballAt(on(a, b, size * 0.25), size))
      colors.push(['#8f3f4c', '#f2cdb8', '#a8567a', '#f2cdb8'][Math.floor(rand() * 4)])
    }
  })

  const group = new Group()
  const materials: Material[] = []
  const add = (material: Material, make: () => ReturnType<typeof many>) => {
    materials.push(material)
    group.add(make())
  }
  const skin = matte('#5c958f', { edge: 0.45, grain: [5, 0.2] })
  materials.push(skin)
  kinds.forEach(({ half, bend }, kind) => {
    const body = new CapsuleGeometry(thick, 2 * half, PHONE ? 6 : 12, PHONE ? 16 : 28, PHONE ? 8 : 14).rotateZ(Math.PI / 2)
    const p = body.getAttribute('position')
    for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + bend * p.getX(i) ** 2)
    body.computeVertexNormals()
    group.add(many(body, skin, whole[kind]))
    // Cut ones: a flat face with the wall around it and the folds inside, reaching in from both sides in turn.
    const y = `(p.y - ${bend.toFixed(3)} * p.x * p.x)`
    const depth = `(${thick.toFixed(3)} - length(vec2(max(abs(p.x) - ${half.toFixed(3)}, 0.0), ${y})))`
    const fold = `(1.0 - smoothstep(0.13, 0.24, abs(fract(p.x * 6.0) - 0.5))) * smoothstep(-0.13, -0.07, ${y} * (mod(floor(p.x * 6.0), 2.0) * 2.0 - 1.0))`
    const cutOpen = matte('#c3ddd0', { cut: depth, edge: 0.5, rim: 0, shade: `mix(0.42, 1.0 - 0.5 * ${fold}, smoothstep(0.03, 0.06, ${depth}))` })
    add(cutOpen, () => many(new PlaneGeometry(2 * (half + thick) + 0.1, 2 * thick + 0.6), cutOpen, open[kind]))
  })
  const grain = matte('#ffffff', { edge: 0.1 })
  add(grain, () => many(new IcosahedronGeometry(1, 2), grain, grains, colors))
  return { group, materials }
}

export function* cell(): Making {
  yield
  const radius = CELL / 2
  const R = radius / UM
  const nucleusAt = NUCLEUS_CENTRE.clone().sub(CELL_CENTRE).divideScalar(UM)
  const nucleusR = NUCLEUS / 2 / UM
  // The corner lies behind the middle of the nucleus, so that most of the nucleus stands out of the cut.
  const corner = new Corner(nucleusAt.clone().addScaledVector(OPEN, -2.7), OPEN)

  const front = matte('#b9544e', { cut: corner.outside, edge: 0.6, grain: [1.7, 0.2] })
  const inside = inner('#4a1d20', { side: BackSide, cut: corner.outside })
  const film = matte('#ffb3a6', { glass: 0.05, edge: 0.4, cut: corner.removed })
  const ball = new SphereGeometry(R, PHONE ? 80 : 128, PHONE ? 60 : 96)
  const group = new Group()
  const ghost = new Mesh(ball, film)
  ghost.renderOrder = 8
  group.add(new Mesh(ball, front), new Mesh(ball, inside), ghost)

  const n = vec(nucleusAt)
  const faces = corner.axes.map((axis, i) => {
    // Soft shade where the nucleus and the other faces are close.
    const shade = `(0.5 + 0.5 * smoothstep(0.0, 1.8, length(p - ${n}) - ${nucleusR.toFixed(3)})) * (0.72 + 0.28 * smoothstep(0.0, 2.2, ${corner.face(i)}))`
    const material = matte('#d98d7c', {
      cut: `min(${corner.face(i)}, length(p - ${n}) - ${nucleusR.toFixed(3)})`,
      shade,
      edge: 0.6,
      grain: [2.6, 0.42],
    })
    const away = axis.dot(corner.at)
    const disc = new CircleGeometry(Math.sqrt(R * R - away * away), 128)
    const turn = new Matrix4().lookAt(axis, new Vector3(), Math.abs(axis.y) > 0.9 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0))
    disc.applyMatrix4(turn.setPosition(axis.clone().multiplyScalar(away)))
    group.add(new Mesh(disc, material))
    return material
  })

  const contents = organelles(corner, nucleusAt, nucleusR, R)
  group.add(contents.group)

  group.position.copy(CELL_CENTRE).divideScalar(UM)
  const holder = new Group().add(group)
  return {
    name: 'cell',
    group: holder,
    unit: UM,
    size: CELL,
    wall: { centre: CELL_CENTRE, radius },
    fades: [
      ...[front, inside, ...faces].map((material) => ({ material, stops: [[5.5e-6, 1], [2.7e-6, 0]] as [number, number][] })),
      // Too small to be seen from further away.
      ...contents.materials.map((material) => ({ material, stops: [[2.2e-4, 0], [1.3e-4, 1], [5.5e-6, 1], [2.7e-6, 0]] as [number, number][] })),
      { material: film, stops: [[6e-5, 0.8], [2.4e-5, 0.6], [1.4e-5, 0]] },
    ],
  }
}
