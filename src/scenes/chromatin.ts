// Scales 6 to 8, nanometres: the chromatin chain, one nucleosome on it, and the double helix.
// Everything is built from the atom positions in 1AOI and 1BNA. Strands, bases and single atoms are only drawn where
// the camera comes close enough to tell them from a plain tube.
import { BufferGeometry, Color, Float32BufferAttribute, Group, IcosahedronGeometry, Matrix4, Mesh, Sphere, Vector3 } from 'three'
import { ConvexGeometry } from 'three/examples/jsm/geometries/ConvexGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {
  bondsOf, chainLine, CHAIN_STEP, CORE_BP, CORE_MIDDLE, FOCUS, HISTONES, hydrogenBonds, LINKER_MIDDLE, middleAt, place, REPEAT, REPEAT_BP, smooth, strand, strandPoints, TARGET,
} from '../dna.ts'
import { HELIX, NM, VAN_DER_WAALS } from '../sizes.ts'
import { letter, type Element, type Letter, type Residue } from '../structures.ts'
import { ballAt, many, PHONE, sticks, surface, Threads, type Fade, type Grid, type Making } from './kit.ts'
import { matte, type Look } from '../look.ts'
import { BOND_RADIUS, SHRINK } from './pair.ts'

/** H3, H4, H2A, H2B. */
const HISTONE_COLORS = ['#6f86c9', '#5fa58d', '#cda25a', '#c27a6b']
export const BASES: Record<Letter, string> = { A: '#6cb07c', T: '#d47068', G: '#dcb357', C: '#6590d2' }
export const STRANDS = ['#c9cde0', '#9aa2c8']
export const DNA = '#b4bad6'
/**
 * Repeats with strands, bases and finer proteins, counted from the target. On the way to one nucleosome the camera looks
 * along the chain towards smaller numbers. There the detail goes on until the chain is lost in the light behind it.
 */
const DETAILED = PHONE ? [-30, 12] : [-24, 12]
/** The chain goes on to both sides until it is out of sight. */
const [FIRST, LAST] = [Math.round(-630 / CHAIN_STEP), Math.round(1100 / CHAIN_STEP)]

/** Detailed repeats that are drawn or left out together. */
const GROUP = 5

type Stops = Fade['stops']
const START: Stops = [[1.25e-5, 0], [6e-6, 1]]
const END: Stops = [[8e-9, 1], [3.9e-9, 0]]
/** The plain shapes lie over the detailed ones like a skin. First the detail comes up under it, then the skin slowly dissolves. */
const [HIDDEN, READY, BARE] = [1.05e-7, 7.5e-8, 3e-8]
/** At the nucleosome a faint sleeve is left around the DNA, so that its path, not quite two turns, is easy to follow. It goes on the way to the double helix. */
const SLEEVE: Stops = [[2.8e-8, 0.36], [2.25e-8, 0.36], [1.56e-8, 0]]
/** The same once more, where the double helix is made of atoms: they come up under the strands and bases, which then dissolve. */
const [ATOMS_HIDDEN, ATOMS_READY, ATOMS_BARE] = [2.25e-8, 2.05e-8, 1.56e-8]

export const STRAND = 0.15
/** Where the atoms are drawn, the strand is only a thin line through the phosphorus atoms. */
const THIN = 0.06
const HYDROGEN_RADIUS = 0.016
export const HYDROGEN_COLOR = '#ffe27a'

/** A soft skin around atoms: the sum of one round hill per atom, measured on a grid. */
function skin(atoms: Vector3[], step: number, soft: number): Grid {
  const margin = 2.5 * soft + 2 * step
  const low = [0, 1, 2].map((c) => Math.min(...atoms.map((p) => p.getComponent(c))) - margin) as Grid['low']
  const size = [0, 1, 2].map((c) => Math.ceil((Math.max(...atoms.map((p) => p.getComponent(c))) + margin - low[c]) / step) + 1) as Grid['size']
  const values = new Float32Array(size[0] * size[1] * size[2])
  const reach = Math.ceil((2.5 * soft) / step)
  for (const p of atoms) {
    const [x, y, z] = [0, 1, 2].map((c) => (p.getComponent(c) - low[c]) / step)
    const [i, j, k] = [Math.round(x), Math.round(y), Math.round(z)]
    for (let c = k - reach; c <= k + reach; c++)
      for (let b = j - reach; b <= j + reach; b++)
        for (let a = i - reach; a <= i + reach; a++) {
          if (a < 0 || b < 0 || c < 0 || a >= size[0] || b >= size[1] || c >= size[2]) continue
          const away = ((a - x) ** 2 + (b - y) ** 2 + (c - z) ** 2) * step * step
          values[a + size[0] * (b + size[1] * c)] += Math.exp(-away / (soft * soft))
        }
  }
  return { low, step, size, values }
}

function painted(geometry: BufferGeometry, color: string): BufferGeometry {
  const { r, g, b } = new Color(color)
  const count = geometry.getAttribute('position').count
  geometry.setAttribute('color', new Float32BufferAttribute(Array.from({ length: count }, () => [r, g, b]).flat(), 3))
  return geometry
}

/** The eight histones of one nucleosome, each with its measured shape. `soft` rounds it off and must be larger than `step`. */
function* histones(step: number, soft: number): Generator<void, BufferGeometry, void> {
  // Inside a protein there are about 56 atoms per cubic nanometre. The skin is where the hills add up to a fifth of that.
  const level = 0.22 * 56 * Math.PI ** 1.5 * soft ** 3
  const parts: BufferGeometry[] = []
  for (const [i, atoms] of HISTONES.entries()) {
    const grid = skin(atoms, step, soft)
    yield
    parts.push(painted(yield* surface(grid, level), HISTONE_COLORS[i % 4]))
    yield
  }
  return mergeGeometries(parts)
}

/** The finished histones, kept for the model that the visitor plays with. */
export const histoneShapes: { coarse?: BufferGeometry; fine?: BufferGeometry } = {}

/** The links from the strands to the bases. */
function links(from: number, to: number): BufferGeometry {
  const threads = new Threads()
  for (const s of [0, 1] as const) {
    const color = new Color(STRANDS[s])
    const line = strand(s, from, to, 4)
    for (let i = from; i < to; i++) {
      const sugar = REPEAT[i][s].atoms.get("C1'")!
      const near = line.reduce((best, p) => (p.distanceToSquared(sugar) < best.distanceToSquared(sugar) ? p : best))
      threads.add([near, sugar], [0.07, 0.07], [color, color], PHONE ? 3 : 5)
    }
  }
  return threads.build()
}

/** A base as a flat plate with the outline of its atoms. */
export function plate(residue: Residue): BufferGeometry {
  // The atoms of the sugar have a prime in their name, those of the phosphate a P.
  const atoms = [...residue.atoms].filter(([name]) => !/['P]/.test(name)).map(([, at]) => at)
  const middle = atoms.reduce((s, p) => s.add(p), new Vector3()).divideScalar(atoms.length)
  const a = residue.atoms.get('N1')!
  const up = residue.atoms.get('N3')!.clone().sub(a).cross(residue.atoms.get('C5')!.clone().sub(a)).normalize()
  const corners = atoms.flatMap((p) => {
    const out = p.clone().addScaledVector(p.clone().sub(middle).normalize(), 0.04)
    return [out.clone().addScaledVector(up, 0.08), out.addScaledVector(up, -0.08)]
  })
  return painted(new ConvexGeometry(corners), BASES[letter(residue)])
}

function* plates(from: number, to: number): Generator<void, BufferGeometry, void> {
  const parts: BufferGeometry[] = []
  for (let i = from; i < to; i++) {
    if (i % 12 === 0) yield
    parts.push(...REPEAT[i].map(plate))
  }
  return mergeGeometries(parts)
}

/** Something that is drawn with another material in different parts of its length. */
interface Part {
  /** Rings of the thread. */
  from: number
  to: number
}

export function* chromatin(): Making {
  yield
  const fades: Fade[] = []
  const paint = (color: string, stops: Stops, look?: Look) => {
    const material = matte(color, look)
    fades.push({ material, stops })
    return material
  }
  /** Something that dissolves evenly: only its front is seen, never one part of it through another. */
  const dissolving = (color: string, stops: Stops, from: number, to: number, look?: Look) => {
    const depth = paint(color, [[from, 0], [from * 0.9999, 0.99], [to, 0.99], [to * 0.9999, 0]], look)
    // Never quite solid, so that it is drawn in its turn among the dissolving things. It has no colour anyway.
    depth.colorWrite = false
    return { color: paint(color, stops, look), depth }
  }
  const colored: Look = { vertexColors: true }
  const plain = paint(DNA, [...START, ...END])
  const protein = paint('#ffffff', [...START, ...END], colored)
  const plainSkin = dissolving(DNA, [...START, [READY, 1], ...SLEEVE], READY, SLEEVE[2][0])
  const proteinSkin = dissolving('#ffffff', [...START, [READY, 1], [BARE, 0]], READY, BARE, colored)
  const detail = paint('#ffffff', [[HIDDEN, 0], [READY, 1], ...END], colored)
  const strandSkin = dissolving('#ffffff', [[HIDDEN, 0], [READY, 1], [ATOMS_READY, 1], [ATOMS_BARE, 0]], ATOMS_READY, ATOMS_BARE, colored)
  const atomStops: Stops = [[ATOMS_HIDDEN, 0], [ATOMS_READY, 1], ...END]
  const chain = new Group()

  /** Puts a dissolving thing into the scene: first its depth, after what is inside it, and then its colour. */
  const addSkin = (order: number, skin: { color: ReturnType<typeof matte>; depth: ReturnType<typeof matte> }, make: (material: ReturnType<typeof matte>) => Mesh) => {
    const depth = make(skin.depth)
    depth.renderOrder = order
    const color = make(skin.color)
    color.renderOrder = order + 1
    chain.add(depth, color)
  }
  /** Shows only a part of a long thread. All parts share the same points, so there is no gap between them. */
  const part = (thread: BufferGeometry, sides: number, { from, to }: Part) => {
    const piece = new BufferGeometry()
    for (const name of ['position', 'normal', 'color']) piece.setAttribute(name, thread.getAttribute(name))
    piece.setIndex(thread.getIndex())
    piece.setDrawRange(from * sides * 6, (to - from) * sides * 6)
    // Only as large as this part, so that it can be left out while it is outside the picture.
    const points: Vector3[] = []
    for (let ring = from; ring <= to; ring += 4) points.push(new Vector3().fromBufferAttribute(piece.getAttribute('position'), Math.min(ring, to) * sides))
    piece.boundingSphere = new Sphere().setFromPoints(points)
    piece.boundingSphere.radius += 3
    return piece
  }
  const shown = (geometry: BufferGeometry, material: ReturnType<typeof matte>) => new Mesh(geometry, material)
  /** The same thing in many places, in groups that are left out while they are outside the picture. */
  const grouped = (geometry: BufferGeometry, material: ReturnType<typeof matte>, places: Matrix4[], size: number) => {
    for (let i = 0; i < places.length; i += size) {
      const mesh = many(geometry, material, places.slice(i, i + size))
      mesh.frustumCulled = true
      chain.add(mesh)
    }
  }

  // Each piece is built once and then put in many places.
  const cores = new Map<number, Matrix4>()
  const linkers = new Map<number, Matrix4>()
  for (let k = FIRST; k <= LAST; k++) {
    if (k % 20 === 0) yield
    cores.set(k, place(k, CORE_MIDDLE))
    linkers.set(k, place(k, LINKER_MIDDLE))
  }
  const pick = (places: Map<number, Matrix4>, wanted: (k: number) => boolean) => [...places].filter(([k]) => wanted(k)).map(([, m]) => m)
  const detailed = (k: number) => k >= DETAILED[0] && k <= DETAILED[1]

  const [coarse, coarsest, fine] = [yield* histones(PHONE ? 0.8 : 0.65, 0.8), yield* histones(1.3, 1), yield* histones(PHONE ? 0.36 : 0.3, 0.36)]
  Object.assign(histoneShapes, { coarse, fine })
  grouped(coarse, protein, pick(cores, (k) => k < DETAILED[0]), 20)
  grouped(coarse, protein, pick(cores, (k) => k > DETAILED[1]), 20)
  grouped(fine, detail, pick(cores, detailed), GROUP)
  addSkin(3, proteinSkin, (m) => many(coarse, m, pick(cores, detailed)))
  yield

  // The whole chain is one plain tube, as wide as the double helix, so it has no joints that could open.
  const radius = HELIX / NM / 2
  const white = new Color('#ffffff')
  /** Middles of the double helix, evenly spread over the two pieces of a repeat. */
  const middles = (perPoint: number) => {
    const spread = (from: number, to: number) => {
      const count = Math.round((to - from) / perPoint)
      return Array.from({ length: count }, (_, n) => middleAt(Math.round(from + ((n + 0.5) * (to - from)) / count)))
    }
    return { core: spread(0, CORE_BP), linker: spread(CORE_BP, REPEAT_BP) }
  }
  const dense = middles(PHONE ? 4 : 3)
  yield
  const loose = middles(6)
  yield
  const run = (points: typeof dense, coreAt: Matrix4, linkerAt: Matrix4) => [
    ...points.core.map((p) => p.clone().applyMatrix4(coreAt)),
    ...points.linker.map((p) => p.clone().applyMatrix4(linkerAt)),
  ]
  const TUBE_SIDES = PHONE ? 7 : 9
  const tube = new Threads()
  const middle = [...cores].flatMap(([k, m]) => run(dense, m, linkers.get(k)!))
  yield* tube.grow(middle, () => radius, () => white, TUBE_SIDES)
  const tubeThread = yield* tube.built()
  yield
  const perRepeat = dense.core.length + dense.linker.length
  // From the first detailed nucleosome to the end of the last one.
  const [from, to] = [(DETAILED[0] - FIRST) * perRepeat, (DETAILED[1] - FIRST) * perRepeat + dense.core.length]
  chain.add(shown(part(tubeThread, TUBE_SIDES, { from: 0, to: from }), plain), shown(part(tubeThread, TUBE_SIDES, { from: to, to: middle.length - 1 }), plain))
  addSkin(5, plainSkin, (m) => shown(part(tubeThread, TUBE_SIDES, { from, to }), m))

  // The detailed DNA under it. The strands, too, run through without a joint.
  yield
  const ks = [...cores.keys()].filter(detailed)
  const PER_PAIR = PHONE ? 2 : 3
  const STRAND_SIDES = PHONE ? 5 : 6
  const thin = new Threads()
  const strands = new Threads()
  const steps = (ks.length * REPEAT_BP - 3) * PER_PAIR
  // The linker where the journey ends, in rings of the strands. The line below starts at base pair 1.
  const here = { from: ((0 - DETAILED[0]) * REPEAT_BP + CORE_BP - 2) * PER_PAIR, to: ((1 - DETAILED[0]) * REPEAT_BP - 1) * PER_PAIR }
  for (const s of [0, 1] as const) {
    const own = strandPoints(s, 0, REPEAT_BP - 1)
    const points = ks.flatMap((k) => own.map((p, i) => p.clone().applyMatrix4((i < CORE_BP ? cores : linkers).get(k)!)))
    yield
    const line = smooth(points, 1, points.length - 2, PER_PAIR)
    yield
    const color = new Color(STRANDS[s])
    yield* strands.grow(line, () => STRAND, () => color, STRAND_SIDES)
    // Between the atoms the strand gets thin. At both ends it is as thick as the strand it continues.
    const width = (i: number) => {
      const t = Math.min(1, Math.max(0, Math.min(i - here.from, here.to - i) / (2.5 * PER_PAIR)))
      return STRAND + (THIN - STRAND) * t * t * (3 - 2 * t)
    }
    const near = line.slice(here.from, here.to + 1)
    thin.add(near, near.map((_, i) => width(i + here.from)), near.map(() => color), STRAND_SIDES)
  }
  const strandThread = yield* strands.built()
  yield
  for (const s of [0, 1]) {
    const start = s * steps
    const size = GROUP * REPEAT_BP * PER_PAIR
    for (const side of [{ from: 0, to: here.from }, { from: here.to, to: steps }])
      for (let from = side.from; from < side.to; from += size)
        chain.add(shown(part(strandThread, STRAND_SIDES, { from: start + from, to: start + Math.min(from + size, side.to) }), detail))
    addSkin(1, strandSkin, (m) => shown(part(strandThread, STRAND_SIDES, { from: start + here.from, to: start + here.to }), m))
  }
  yield
  const nearCores = pick(cores, detailed)
  const otherLinkers = pick(linkers, (k) => detailed(k) && k !== 0 && k !== DETAILED[1])
  const linkerLinks = links(CORE_BP, REPEAT_BP)
  yield
  const linkerPlates = yield* plates(CORE_BP, REPEAT_BP)
  const coreLinks = links(0, CORE_BP)
  yield
  for (const geometry of [coreLinks, yield* plates(0, CORE_BP)]) grouped(geometry, detail, nearCores, GROUP)
  for (const geometry of [linkerLinks, linkerPlates]) grouped(geometry, detail, otherLinkers, GROUP)
  for (const geometry of [linkerLinks, linkerPlates]) addSkin(1, strandSkin, (m) => many(geometry, m, [linkers.get(0)!]))
  yield

  // The linker where the journey ends: every atom of the four copies of 1BNA.
  const byElement: Record<Element, { places: Matrix4[]; colors: string[] }> = { C: { places: [], colors: [] }, N: { places: [], colors: [] }, O: { places: [], colors: [] }, P: { places: [], colors: [] } }
  const rods: [Vector3, Vector3][] = []
  for (let from = CORE_BP; from < REPEAT_BP; from += 12) {
    yield
    const atoms = REPEAT.slice(from, from + 12).flatMap((pair, n) =>
      pair.flatMap((residue, s) =>
        [...residue.atoms].map(([name, at]) => ({ at, target: from + n === TARGET, element: name[0] as Element, color: /['P]/.test(name) ? STRANDS[s] : BASES[letter(residue)] })),
      ),
    )
    for (const { at, target, element, color } of atoms) {
      if (target) continue // This pair is drawn in its own scene.
      byElement[element].places.push(ballAt(at, (VAN_DER_WAALS[element] / NM) * SHRINK))
      byElement[element].colors.push(color)
    }
    for (const [a, b] of bondsOf(atoms.map((a) => a.at))) if (!atoms[a].target || !atoms[b].target) rods.push([atoms[a].at, atoms[b].at])
  }
  const atoms = new Group()
  atoms.applyMatrix4(linkers.get(0)!)
  const ball = new IcosahedronGeometry(1, 2)
  const atom = paint('#ffffff', atomStops)
  for (const { places, colors } of Object.values(byElement)) atoms.add(many(ball, atom, places, colors))
  atoms.add(sticks(rods, BOND_RADIUS, paint(DNA, atomStops), 8))
  // The hydrogen bonds between the two bases of every pair, two or three, as rows of short pieces. They are thicker than on the
  // last stop, where the camera is five times closer.
  const dashes: [Vector3, Vector3][] = []
  for (const pair of REPEAT.slice(CORE_BP, REPEAT_BP))
    for (const [a, b] of hydrogenBonds(pair)) {
      const [start, end] = [a.clone().lerp(b, 0.2), b.clone().lerp(a, 0.2)]
      for (let i = 0; i < 3; i++) dashes.push([start.clone().lerp(end, i / 3 + 0.03), start.clone().lerp(end, i / 3 + 0.3)])
    }
  const yellow = paint(HYDROGEN_COLOR, atomStops, { edge: 0.2, rim: 0.8 })
  // They shine a little by themselves, so that they stand out from the atoms around them.
  yellow.emissive.set(HYDROGEN_COLOR)
  yellow.emissiveIntensity = 0.45
  atoms.add(sticks(dashes, HYDROGEN_RADIUS, yellow, 8))
  chain.add(atoms, shown(thin.build(), paint('#ffffff', atomStops, colored)))

  // Other chains behind the one we follow. Their line keeps clear of it.
  const ways: [number, number, number, number][] = [
    [120, 150, -190, 0.35], [-60, -170, -260, -0.5], [420, -140, -210, 0.8], [640, 170, -240, -0.25], [260, 30, -330, 0.1],
    [880, -120, -200, 0.45], [1120, 90, -260, -0.6],
  ]
  const coresBehind: Matrix4[] = []
  const behind = new Threads()
  const reach = Math.round(232 / CHAIN_STEP)
  // Phones draw only the nearest of them.
  for (const [c, [x, y, z, tilt]] of ways.slice(0, PHONE ? 4 : undefined).entries()) {
    yield
    const line = (s: number, out = new Vector3()) => {
      chainLine(s * (c % 2 ? -1 : 1) + c * 90, out)
      const bend = new Vector3(s, out.y, out.z * 0.4)
      return out.copy(bend.applyAxisAngle(new Vector3(0, 0, 1), tilt)).add(new Vector3(x, y, z))
    }
    const points: Vector3[] = []
    for (let k = -reach; k <= reach; k++) {
      const at = place(k, CORE_MIDDLE, line)
      coresBehind.push(at)
      points.push(...run(loose, at, place(k, LINKER_MIDDLE, line)))
    }
    yield
    yield* behind.grow(points, () => radius, () => white, 5)
  }
  yield
  // They are gone before the detail shows, so plain and detailed DNA are never side by side.
  const gone: Stops = [...START, [1.5e-7, 1], [READY, 0]]
  chain.add(many(coarsest, paint('#8a8a96', gone, colored), coresBehind), shown(yield* behind.built(), paint('#747a9c', gone)))

  chain.position.copy(FOCUS).negate()
  const group = new Group().add(chain)
  return {
    name: 'chromatin',
    group,
    unit: NM,
    size: 1200 * NM,
    fades,
  }
}
