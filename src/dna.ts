// The path of the DNA in nanometres: wrapped around nucleosomes, joined by linkers.
// No structure file is used. The wrap follows the measured radius, pitch and number of turns.
import { Vector3 } from 'three'
import { BP_PER_TURN, CORE_BP, LINKER_BP, NM, RISE, WRAP_PITCH, WRAP_RADIUS, WRAP_TURNS } from './sizes.ts'

const R = WRAP_RADIUS / NM
const PITCH = WRAP_PITCH / NM
export const RISE_NM = RISE / NM
const TURN_LENGTH = Math.hypot(2 * Math.PI * R, PITCH)
const HALF_ANGLE = Math.PI * WRAP_TURNS
const CORE_LENGTH = CORE_BP * RISE_NM
export const LINKER_LENGTH = LINKER_BP * RISE_NM

/** How far the nucleosome centres sit from the middle line of the chain. */
const SIDE = 10

export interface Nucleosome {
  centre: Vector3
  /** From the centre towards the middle of the wrapped DNA. */
  dyad: Vector3
  /** Axis of the disc. */
  axis: Vector3
  third: Vector3
}

/** A gently bending line; s is the distance along x from the target nucleosome. */
export function chainLine(s: number, out = new Vector3()): Vector3 {
  return out.set(s, 46 * Math.sin(s / 330) * Math.sin(s / 210), -40 * (1 - Math.cos(s / 260)))
}

function onWrap(n: Nucleosome, angle: number, out = new Vector3()): Vector3 {
  // Minus: the superhelix is left-handed.
  return out
    .copy(n.centre)
    .addScaledVector(n.dyad, R * Math.cos(angle))
    .addScaledVector(n.third, R * Math.sin(angle))
    .addScaledVector(n.axis, (-PITCH * angle) / (2 * Math.PI))
}

function wrapTangent(n: Nucleosome, angle: number): Vector3 {
  return new Vector3()
    .addScaledVector(n.dyad, -R * Math.sin(angle))
    .addScaledVector(n.third, R * Math.cos(angle))
    .addScaledVector(n.axis, -PITCH / (2 * Math.PI))
    .normalize()
}

/** Point at distance u (-CORE_LENGTH/2 to +CORE_LENGTH/2) from the dyad, along the DNA. Past the wrap it runs straight on. */
export function onCore(n: Nucleosome, u: number): Vector3 {
  const wrapped = HALF_ANGLE * (TURN_LENGTH / (2 * Math.PI))
  if (Math.abs(u) <= wrapped) return onWrap(n, (u * 2 * Math.PI) / TURN_LENGTH)
  const end = Math.sign(u) * HALF_ANGLE
  return onWrap(n, end).addScaledVector(wrapTangent(n, end), u - Math.sign(u) * wrapped)
}

function place(index: number, step: number, line: typeof chainLine, turn: number): Nucleosome {
  const s = index * step
  const along = line(s + 1).sub(line(s - 1)).normalize()
  // Neighbours sit on opposite sides, and the zigzag slowly turns.
  const angle = index * Math.PI + turn * index
  const side = new Vector3(0, 0, 1).addScaledVector(along, -along.z).normalize().applyAxisAngle(along, angle)
  const dyad = side.clone().negate()
  const third = along.clone().negate()
  const axis = dyad.clone().cross(third).normalize()
  return { centre: line(s).addScaledVector(side, SIDE), dyad, axis, third }
}

function linkerPoints(a: Nucleosome, b: Nucleosome): Vector3[] {
  const p = onCore(a, CORE_LENGTH / 2)
  const q = onCore(b, -CORE_LENGTH / 2)
  const dp = wrapTangent(a, HALF_ANGLE)
  const dq = wrapTangent(b, -HALF_ANGLE)
  const reach = p.distanceTo(q) * 2
  const points: Vector3[] = []
  for (let i = 0; i <= 24; i++) {
    const t = i / 24
    const t2 = t * t
    const t3 = t2 * t
    points.push(
      new Vector3()
        .addScaledVector(p, 2 * t3 - 3 * t2 + 1)
        .addScaledVector(dp, (t3 - 2 * t2 + t) * reach)
        .addScaledVector(q, -2 * t3 + 3 * t2)
        .addScaledVector(dq, (t3 - t2) * reach),
    )
  }
  return points
}

export function lengthOf(points: Vector3[]): number {
  let length = 0
  for (let i = 1; i < points.length; i++) length += points[i].distanceTo(points[i - 1])
  return length
}

const TURN = 0.9

/** The spacing along the chain at which an average linker has the measured length. */
function findStep(): number {
  let low = 4
  let high = 30
  for (let i = 0; i < 30; i++) {
    const step = (low + high) / 2
    const straight = (s: number, out = new Vector3()) => out.set(s, 0, 0)
    const length = lengthOf(linkerPoints(place(0, step, straight, TURN), place(1, step, straight, TURN)))
    if (length < LINKER_LENGTH) low = step
    else high = step
  }
  return (low + high) / 2
}

export const CHAIN_STEP = findStep()

export function nucleosomes(from: number, to: number, line = chainLine): Nucleosome[] {
  return Array.from({ length: to - from + 1 }, (_, i) => place(from + i, CHAIN_STEP, line, TURN))
}

/** Centre line of the DNA through a row of nucleosomes, evenly sampled at every base pair. */
export function dnaPath(row: Nucleosome[]): Vector3[] {
  const raw: Vector3[] = []
  row.forEach((n, i) => {
    for (let k = 0; k <= 2 * CORE_BP; k++) raw.push(onCore(n, (k / (2 * CORE_BP) - 0.5) * CORE_LENGTH))
    if (i < row.length - 1) raw.push(...linkerPoints(n, row[i + 1]).slice(1, -1))
  })
  const even: Vector3[] = [raw[0].clone()]
  let need = RISE_NM
  for (let i = 1; i < raw.length; i++) {
    const a = raw[i - 1]
    const b = raw[i]
    const length = a.distanceTo(b)
    let at = need
    while (at <= length) {
      even.push(a.clone().lerp(b, at / length))
      at += RISE_NM
    }
    need = at - length
  }
  return even
}

export interface PairFrame {
  at: Vector3
  /** Towards the major groove. */
  x: Vector3
  /** From one strand to the other. */
  y: Vector3
  /** Along the helix. */
  z: Vector3
}

/** A frame for every base pair. The twist is right-handed; `anchor` has x facing `facing`. */
export function pairFrames(path: Vector3[], anchor: number, facing: Vector3): PairFrame[] {
  const tangent = (i: number) =>
    path[Math.min(i + 1, path.length - 1)].clone().sub(path[Math.max(i - 1, 0)]).normalize()
  const normals: Vector3[] = new Array(path.length)
  const start = tangent(anchor)
  normals[anchor] = facing.clone().addScaledVector(start, -facing.dot(start)).normalize()
  for (const dir of [1, -1]) {
    for (let i = anchor + dir; i >= 0 && i < path.length; i += dir) {
      const t = tangent(i)
      const n = normals[i - dir].clone()
      normals[i] = n.addScaledVector(t, -n.dot(t)).normalize()
    }
  }
  return path.map((at, i) => {
    const z = tangent(i)
    const x = normals[i].clone().applyAxisAngle(z, ((i - anchor) * 2 * Math.PI) / BP_PER_TURN)
    return { at, x, y: z.clone().cross(x), z }
  })
}

/** The base pair the journey ends at: on the target nucleosome, halfway round from the dyad. */
const TARGET_FROM_DYAD = Math.round(TURN_LENGTH / 2 / RISE_NM) * RISE_NM

const target = nucleosomes(0, 0)[0]
/** Where that pair is, in the coordinates of this file. Every scene is built around it. */
export const FOCUS = onCore(target, TARGET_FROM_DYAD)
export const TARGET_CENTRE = target.centre.clone()
export const TARGET_AXIS = target.axis.clone()
export const TARGET_OUT = FOCUS.clone().sub(target.centre).projectOnPlane(target.axis).normalize()
export const TARGET_ALONG = onCore(target, TARGET_FROM_DYAD + 0.05).sub(onCore(target, TARGET_FROM_DYAD - 0.05)).normalize()

// One A–T pair. Flat standard coordinates in ångströms, Olson et al. 2001: x to the major groove, y along the pair.
export type Element = 'H' | 'C' | 'N' | 'O'
export interface Atom {
  name: string
  base: 'A' | 'T'
  element: Element
  at: [number, number, number]
}

const A_ATOMS: Record<string, [number, number]> = {
  "C1'": [-2.479, 5.346], N9: [-1.291, 4.498], C8: [0.024, 4.897], N7: [0.877, 3.902], C5: [0.071, 2.771], C6: [0.369, 1.398],
  N6: [1.611, 0.909], N1: [-0.668, 0.532], C2: [-1.912, 1.023], N3: [-2.32, 2.29], C4: [-1.267, 3.124],
}
const T_ATOMS: Record<string, [number, number]> = {
  "C1'": [-2.481, 5.354], N1: [-1.284, 4.5], C2: [-1.462, 3.135], O2: [-2.562, 2.608], N3: [-0.298, 2.407], C4: [0.994, 2.897],
  O4: [1.944, 2.119], C5: [1.106, 4.338], C7: [2.466, 4.961], C6: [-0.024, 5.057],
}
const A_BONDS = ["C1' N9", 'N9 C8', 'C8 N7', 'N7 C5', 'C5 C6', 'C6 N6', 'C6 N1', 'N1 C2', 'C2 N3', 'N3 C4', 'C4 C5', 'C4 N9']
const T_BONDS = ["C1' N1", 'N1 C2', 'C2 O2', 'C2 N3', 'N3 C4', 'C4 O4', 'C4 C5', 'C5 C7', 'C5 C6', 'C6 N1']

/** Hydrogens are not in the table: they are placed at usual bond lengths, in the plane of the ring. */
const CH = 1.08
const NH = 1.01

function build(): { atoms: Atom[]; bonds: [number, number][]; hydrogenBonds: [number, number][] } {
  const atoms: Atom[] = []
  const bonds: [number, number][] = []
  const index = (base: string, name: string) => atoms.findIndex((a) => a.base === base && a.name === name)
  const link = (base: string, list: string[]) =>
    list.forEach((b) => bonds.push(b.split(' ').map((n) => index(base, n)) as [number, number]))
  const add = (base: 'A' | 'T', name: string, from: string, at: [number, number, number]) => {
    atoms.push({ name, base, element: 'H', at })
    bonds.push([index(base, from), atoms.length - 1])
  }
  for (const [base, table, flip] of [['A', A_ATOMS, 1], ['T', T_ATOMS, -1]] as const) {
    for (const [name, [x, y]] of Object.entries(table)) {
      atoms.push({ name, base, element: name[0] as Element, at: [x, y * flip, 0] })
    }
  }
  link('A', A_BONDS)
  link('T', T_BONDS)
  const outward = (base: 'A' | 'T', from: string, neighbours: string[], length: number): [number, number, number] => {
    const p = atoms[index(base, from)].at
    let dx = 0
    let dy = 0
    for (const n of neighbours) {
      const q = atoms[index(base, n)].at
      const l = Math.hypot(p[0] - q[0], p[1] - q[1])
      dx += (p[0] - q[0]) / l
      dy += (p[1] - q[1]) / l
    }
    const l = Math.hypot(dx, dy)
    return [p[0] + (dx / l) * length, p[1] + (dy / l) * length, 0]
  }
  add('A', 'H8', 'C8', outward('A', 'C8', ['N9', 'N7'], CH))
  add('A', 'H2', 'C2', outward('A', 'C2', ['N1', 'N3'], CH))
  // The two hydrogens of the amino group: 120 degrees from the C6–N6 bond, in the plane.
  const n6 = atoms[index('A', 'N6')].at
  const c6 = atoms[index('A', 'C6')].at
  const bond = Math.atan2(n6[1] - c6[1], n6[0] - c6[0])
  for (const [name, turn] of [['H61', -Math.PI / 3], ['H62', Math.PI / 3]] as const) {
    add('A', name, 'N6', [n6[0] + NH * Math.cos(bond + turn), n6[1] + NH * Math.sin(bond + turn), 0])
  }
  add('T', 'H3', 'N3', outward('T', 'N3', ['C2', 'C4'], NH))
  add('T', 'H6', 'C6', outward('T', 'C6', ['N1', 'C5'], CH))
  // The methyl group: three hydrogens around the C5–C7 bond, 109.5 degrees from it.
  const c7 = new Vector3(...atoms[index('T', 'C7')].at)
  const away = c7.clone().sub(new Vector3(...atoms[index('T', 'C5')].at)).normalize()
  const across = new Vector3(0, 0, 1).cross(away)
  for (let i = 0; i < 3; i++) {
    const round = across.clone().applyAxisAngle(away, (i * 2 * Math.PI) / 3)
    const h = c7.clone().addScaledVector(away, 1.09 * Math.cos(1.2305)).addScaledVector(round, 1.09 * Math.sin(1.2305))
    add('T', `H7${i + 1}`, 'C7', h.toArray() as [number, number, number])
  }
  return {
    atoms,
    bonds,
    hydrogenBonds: [
      [index('A', 'H61'), index('T', 'O4')],
      [index('T', 'H3'), index('A', 'N1')],
    ],
  }
}

export const PAIR = build()
