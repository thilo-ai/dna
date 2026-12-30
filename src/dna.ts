// The chain of DNA in nanometres: measured nucleosomes (1AOI), joined by copies of the measured double helix (1BNA).
import { Matrix4, Vector3 } from 'three'
import { CORE_PAIRS, HELIX_PAIRS, HISTONE_CHAINS, lay, letter, middleOf, moved, screwOf, turnAround, type Element, type Pair } from './structures.ts'

// ---- One nucleosome and the DNA to the next one, in the coordinates of 1AOI.

const sugars = (pairs: Pair[]) => pairs.flatMap((p) => p.map((r) => r.atoms.get("C1'")!))
/** One step along the double helix: 1BNA laid over itself, one base pair further. */
export const STEP = screwOf(lay(sugars(HELIX_PAIRS.slice(0, 11)), sugars(HELIX_PAIRS.slice(1))))
export const RISE_NM = STEP.shift
export const BP_PER_TURN = (2 * Math.PI) / STEP.angle

/** 1BNA has 12 base pairs. That is too short to reach the next nucleosome, so it is repeated. */
export const COPIES = 4
export const CORE_BP = CORE_PAIRS.length
export const LINKER_BP = COPIES * HELIX_PAIRS.length
/** Base pairs from one nucleosome to the next. */
export const REPEAT_BP = CORE_BP + LINKER_BP

/**
 * How the DNA bends where two pieces meet, in degrees around two directions across the helix. Without it the chain would be
 * folded so tightly that nothing could be seen. These are the smallest bends that open it to one nucleosome every 7.8 nm.
 */
const BENDS = [[-9.2, -5.5], [-5.8, 5.2], [-1.2, -2.6], [-8.7, 1], [-2.2, 11.2]]

/** How many base pairs of the two structures are laid over each other where they meet. */
const OVERLAP = 4

/** Twelve steps along the helix. */
export const next = new Matrix4()
  .makeTranslation(STEP.axis.clone().multiplyScalar(STEP.shift * 12))
  .multiply(turnAround(STEP.at, STEP.axis, STEP.angle * 12))
const placeOnAxis = (p: Vector3) => p.clone().sub(STEP.at).dot(STEP.axis)
const lastPlace = placeOnAxis(middleOf(HELIX_PAIRS[11]))
const joint = STEP.at.clone().addScaledVector(STEP.axis, lastPlace + (lastPlace - placeOnAxis(middleOf(HELIX_PAIRS[0]))) / 22)
const across = new Vector3(1, 0, 0).projectOnPlane(STEP.axis).normalize()
const across2 = STEP.axis.clone().cross(across)

const copies: Matrix4[] = []
/** From one nucleosome to the next, still in the coordinates of 1AOI. */
const repeat = (() => {
  // Lay the end of 1BNA over the end of the wound DNA, and go on from there, twelve base pairs at a time.
  const at = lay(sugars(HELIX_PAIRS.slice(-OVERLAP)), sugars(CORE_PAIRS.slice(-OVERLAP)))
  BENDS.forEach(([a, b], i) => {
    const bend = across.clone().multiplyScalar(a).addScaledVector(across2, b)
    const angle = (bend.length() * Math.PI) / 180
    at.multiply(turnAround(joint, bend.normalize(), angle)).multiply(next)
    if (i < COPIES) copies.push(at.clone())
  })
  return at.multiply(lay(sugars(HELIX_PAIRS.slice(0, OVERLAP)), sugars(CORE_PAIRS.slice(0, OVERLAP))).invert())
})()

// ---- The same, turned so that the straight chain runs along x.

const chain = screwOf(repeat)
export const CHAIN_STEP = chain.shift
const linkerMiddle = copies.flatMap((m) => HELIX_PAIRS.map((p) => middleOf(p).applyMatrix4(m))).reduce((s, p) => s.add(p), new Vector3()).divideScalar(LINKER_BP)
const upright = (() => {
  const x = chain.axis
  const out = linkerMiddle.clone().sub(chain.at)
  out.addScaledVector(x, -out.dot(x)).normalize()
  const turn = new Matrix4().makeBasis(x, out, x.clone().cross(out)).transpose()
  const start = linkerMiddle.clone().sub(chain.at).dot(x)
  return new Matrix4()
    .copy(turn)
    .multiply(new Matrix4().makeTranslation(chain.at.clone().addScaledVector(x, start).negate()))
})()

/** One repeat of the chain: the 146 base pairs of a nucleosome, then those of the linker behind it. */
export const REPEAT: Pair[] = [
  ...CORE_PAIRS.map((p) => moved(p, upright)),
  ...copies.flatMap((m) => HELIX_PAIRS.map((p) => moved(p, upright.clone().multiply(m)))),
]
export const HISTONES = HISTONE_CHAINS.map((chain) => chain.map((p) => p.clone().applyMatrix4(upright)))

const average = (points: Vector3[]) => points.reduce((s, p) => s.add(p), new Vector3()).divideScalar(points.length)
/** The middles of the two rigid pieces of a repeat. */
export const CORE_MIDDLE = average(HISTONES.flat())
export const LINKER_MIDDLE = average(REPEAT.slice(CORE_BP).map(middleOf))

/** From repeat 0 to repeat k of the straight chain. */
const along = (k: number) => new Matrix4().makeRotationX(k * chain.angle).setPosition(k * chain.shift, 0, 0)

/** Base pair i of the endless straight chain, counted from the start of nucleosome 0. */
function pairAt(i: number): Pair {
  const k = Math.floor(i / REPEAT_BP)
  const pair = REPEAT[i - k * REPEAT_BP]
  return k === 0 ? pair : moved(pair, along(k))
}

/** A smooth line through points[from] to points[to]; the points before and after only give the direction. */
export function smooth(points: Vector3[], from: number, to: number, perPoint: number): Vector3[] {
  const line: Vector3[] = []
  const count = Math.round((to - from) * perPoint)
  for (let n = 0; n <= count; n++) {
    const at = from + ((to - from) * n) / count
    const i = Math.min(Math.floor(at), to - 1)
    const t = at - i
    const [a, b, c, d] = [points[i - 1], points[i], points[i + 1], points[i + 2]]
    line.push(
      new Vector3()
        .addScaledVector(a, ((2 - t) * t - 1) * t * 0.5)
        .addScaledVector(b, ((3 * t - 5) * t * t + 2) * 0.5)
        .addScaledVector(c, ((4 - 3 * t) * t + 1) * t * 0.5)
        .addScaledVector(d, (t - 1) * t * t * 0.5),
    )
  }
  return line
}

/** The places of one strand at base pairs `from` to `to`: its phosphorus atoms. */
export function strandPoints(which: 0 | 1, from: number, to: number): Vector3[] {
  const points: Vector3[] = []
  for (let i = from; i <= to; i++) {
    const { atoms } = pairAt(i)[which]
    // The first residue of every strand in the files has no phosphate. Its place is between the two oxygens it would join.
    const before = () => pairAt(which ? i + 1 : i - 1)[which].atoms.get("O3'")!
    points.push(atoms.get('P') ?? before().clone().lerp(atoms.get("O5'")!, 0.5))
  }
  return points
}

export const strand = (which: 0 | 1, from: number, to: number, perPair: number) => smooth(strandPoints(which, from - 1, to + 2), 1, 1 + to - from, perPair)

/** The middle of the double helix at base pair i, averaged over one turn, for the places where it is drawn as one plain tube. */
export const middleAt = (i: number) => average(Array.from({ length: 11 }, (_, k) => middleOf(pairAt(i + k - 5))))

/** A gently bending line; s is the distance along x from the end of the journey. */
export function chainLine(s: number, out = new Vector3()): Vector3 {
  return out.set(s, 46 * Math.sin(s / 330) * Math.sin(s / 210), -40 * (1 - Math.cos(s / 260)))
}

/**
 * Where a piece of repeat k goes when the chain follows a bending line. `middle` is the middle of the piece in repeat 0.
 * Every piece stays exactly as measured; only the joints between them give way, by about one degree.
 */
export function place(k: number, middle: Vector3, line = chainLine): Matrix4 {
  const piece = along(k)
  const s = middle.clone().applyMatrix4(piece).x
  const x = line(s + 1).clone().sub(line(s - 1)).normalize()
  const z = new Vector3(0, 0, 1).addScaledVector(x, -x.z).normalize()
  return new Matrix4()
    .makeBasis(x, z.clone().cross(x), z)
    .setPosition(line(s))
    .multiply(new Matrix4().makeTranslation(-s, 0, 0))
    .multiply(piece)
}

// ---- The end of the journey: A5 and T20 of 1BNA, in the third copy after nucleosome 0.

export const TARGET = CORE_BP + 2 * 12 + 4
const linker = place(0, LINKER_MIDDLE)
const target = moved(REPEAT[TARGET], linker)
/** The middle of that pair. Every scene is built around it. */
export const FOCUS = average(target.flatMap((r) => [...r.atoms.values()]))

/** Neighbouring atoms closer than this are bonded; the next nearest are more than 0.2 nm apart. */
const BOND = 0.19

export interface Atom {
  name: string
  base: 'A' | 'T'
  element: Element
  /** Nanometres from FOCUS. */
  at: Vector3
}

/** Which of the points are bonded, by their distance. */
export function bondsOf(points: Vector3[]): [number, number][] {
  const bonds: [number, number][] = []
  for (let i = 0; i < points.length; i++)
    for (let j = i + 1; j < points.length; j++) if (points[i].distanceToSquared(points[j]) < BOND * BOND) bonds.push([i, j])
  return bonds
}

/** The atoms that the hydrogen bonds of a base pair join: two bonds between A and T, three between G and C. */
const HYDROGEN = { A: [['N6', 'O4'], ['N1', 'N3']], G: [['O6', 'N4'], ['N1', 'N3'], ['N2', 'O2']] }

/** The hydrogen bonds of a base pair, each from an atom of the larger base to an atom of the smaller one. */
export function hydrogenBonds(pair: Pair): [Vector3, Vector3][] {
  const [large, small] = letter(pair[0]) === 'A' || letter(pair[0]) === 'G' ? pair : [pair[1], pair[0]]
  return HYDROGEN[letter(large) as 'A' | 'G'].map(([from, to]) => [large.atoms.get(from)!, small.atoms.get(to)!])
}

/** Every atom of the pair that is in the file. X-rays do not show the hydrogens, so there are none. */
export const PAIR = (() => {
  const atoms: Atom[] = target.flatMap((r, s) =>
    [...r.atoms].map(([name, at]) => ({ name, base: s ? ('T' as const) : ('A' as const), element: name[0] as Element, at: at.clone().sub(FOCUS) })),
  )
  const index = (base: string, name: string) => atoms.findIndex((a) => a.base === base && a.name === name)
  return {
    atoms,
    bonds: bondsOf(atoms.map((a) => a.at)),
    hydrogenBonds: [
      [index('A', 'N6'), index('T', 'O4')],
      [index('A', 'N1'), index('T', 'N3')],
    ],
  }
})()

// ---- Directions for the camera.

const direction = (v: Vector3) => v.transformDirection(linker)
const sugar = (r: 0 | 1) => target[r].atoms.get("C1'")!
/** Along the double helix at the end of the journey. */
export const TARGET_ALONG = direction(middleOf(REPEAT[TARGET + 4]).sub(middleOf(REPEAT[TARGET - 4])))
/** Across the pair, from the sugar of A to the sugar of T. */
export const TARGET_ACROSS = sugar(1).clone().sub(sugar(0)).projectOnPlane(TARGET_ALONG).normalize()
const nucleosome = place(0, CORE_MIDDLE)
export const TARGET_CENTRE = CORE_MIDDLE.clone().applyMatrix4(nucleosome)
/** The line around which the DNA is wound: the direction in which the 146 base pairs spread the least. */
export const TARGET_AXIS = (() => {
  const points = REPEAT.slice(0, CORE_BP).map((p) => middleOf(p).applyMatrix4(nucleosome).sub(TARGET_CENTRE))
  const mean = average(points)
  let axis = new Vector3(0.3, 0.5, 0.8)
  const all = points.reduce((s, p) => s + p.distanceToSquared(mean), 0)
  for (let i = 0; i < 500; i++) {
    const spread = new Vector3()
    for (const p of points) spread.addScaledVector(p.clone().sub(mean), p.clone().sub(mean).dot(axis))
    axis = axis.multiplyScalar(all).sub(spread).normalize()
  }
  return axis
})()
/** From the middle of the DNA's coil to the side where it runs past twice, away from both of its ends. */
export const TARGET_BACK = TARGET_CENTRE.clone().sub(middleOf(REPEAT[CORE_BP / 2]).applyMatrix4(nucleosome)).projectOnPlane(TARGET_AXIS).normalize()
