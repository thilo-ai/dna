// Scales 6 to 8, nanometres: the chromatin chain, one nucleosome on it, and the double helix.
// The double helix is only drawn where the camera comes close enough to tell it from a plain tube.
import {
  BoxGeometry, CatmullRomCurve3, Group, IcosahedronGeometry, Matrix4, Mesh, TubeGeometry, Vector3, type BufferGeometry, type Material,
} from 'three'
import { chainLine, dnaPath, FOCUS, nucleosomes, onCore, pairFrames, TARGET_OUT, type Nucleosome } from '../dna.ts'
import { ANGSTROM, HELIX, NM } from '../sizes.ts'
import { ballAt, balls, many, PHONE, random, sticks, type Making } from './kit.ts'
import { matte, type Look } from '../look.ts'

const HISTONES = ['#6f86c9', '#5fa58d', '#cda25a', '#c27a6b']
export const BASES = { A: '#6cb07c', T: '#d47068', G: '#dcb357', C: '#6590d2' }
const STRANDS = ['#c9cde0', '#9aa2c8']
const DNA = '#b4bad6'
/** Nucleosomes with a drawn double helix, counted from the target in both directions. */
const DETAILED = 5

/** Eight balls, one per histone, together as large as the protein core. */
export const HISTONE_RADIUS = 1.55
const HISTONE_RING = 1.62

function histones(row: Nucleosome[]): { matrices: Matrix4[]; colors: string[] } {
  const matrices: Matrix4[] = []
  const colors: string[] = []
  for (const n of row)
    for (let i = 0; i < 8; i++) {
      const layer = i < 4 ? -1 : 1
      const angle = ((i % 4) / 4) * 2 * Math.PI + (layer * Math.PI) / 8
      const at = n.centre
        .clone()
        .addScaledVector(n.dyad, HISTONE_RING * Math.cos(angle))
        .addScaledVector(n.third, HISTONE_RING * Math.sin(angle))
        .addScaledVector(n.axis, layer * 1.2)
      matrices.push(ballAt(at, HISTONE_RADIUS))
      colors.push(HISTONES[i % 4])
    }
  return { matrices, colors }
}

const tube = (points: Vector3[], radius: number, material: Material, perPoint = 1, sides = 6): Mesh<BufferGeometry> =>
  new Mesh(new TubeGeometry(new CatmullRomCurve3(points), Math.round(points.length * perPoint), radius, sides), material)

const every = (points: Vector3[], n: number) => points.filter((_, i) => i % n === 0 || i === points.length - 1)

export function* chromatin(): Making {
  yield
  const rand = random(11)
  const materials: Material[] = []
  const paint = (color: string, look?: Look) => {
    const m = matte(color, look)
    materials.push(m)
    return m
  }
  const protein = paint('#ffffff')
  const plain = paint(DNA)
  const plainBehind = paint('#747a9c')
  const proteinShade = paint('#8a8a96')
  const chain = new Group()

  const row = nucleosomes(-60, 150)
  const middle = 60
  yield
  const all = histones(row)
  chain.add(...balls(protein, all.matrices, (p) => p.distanceTo(FOCUS) < 45, PHONE ? [5, 1] : [8, 2], all.colors))

  yield
  // Plain DNA before and after the detailed part. All three are cut from one path, so the ends meet.
  const path = dnaPath(row)
  yield
  const nearest = (p: Vector3, list: Vector3[]) => {
    let best = 0
    list.forEach((q, i) => {
      if (q.distanceToSquared(p) < list[best].distanceToSquared(p)) best = i
    })
    return best
  }
  const from = nearest(onCore(row[middle - DETAILED], 0), path)
  const to = nearest(onCore(row[middle + DETAILED], 0), path)
  const radius = HELIX / NM / 2
  yield
  chain.add(tube(every(path.slice(0, from + 1), 4), radius, plain, 1.5))
  yield
  chain.add(tube(every(path.slice(to), 4), radius, plain, 1.5))

  yield
  const detail = path.slice(from, to + 1)
  const focus = nearest(FOCUS, detail)
  // Put a base pair exactly at the focus.
  const shift = FOCUS.clone().sub(detail[focus])
  detail.forEach((p) => p.add(shift))
  yield
  const frames = pairFrames(detail, focus, TARGET_OUT)
  const A = ANGSTROM / NM
  const STRAND = 0.15
  const strandAt = radius - STRAND
  const sugar = Math.hypot(2.48, 5.35)
  const strands: Vector3[][] = [[], []]
  const bars: [Vector3, Vector3][] = []
  const boxes: Matrix4[] = []
  const colors: string[] = []
  frames.forEach((f, i) => {
    const point = (x: number, y: number) => f.at.clone().addScaledVector(f.x, x).addScaledVector(f.y, y)
    const kind = i === focus ? 'A' : 'ACGT'[Math.floor(rand() * 4)]
    const pair = { A: 'AT', T: 'TA', G: 'GC', C: 'CG' }[kind] as 'AT' | 'TA' | 'GC' | 'CG'
    for (const [s, side] of [[0, 1], [1, -1]] as const) {
      strands[s].push(point((-2.48 / sugar) * strandAt, ((side * 5.35) / sugar) * strandAt))
      if (i === focus) continue // This one is drawn as atoms.
      const base = pair[s] as keyof typeof BASES
      const large = base === 'A' || base === 'G'
      // The large base reaches past the middle: the two meet 0.94 Å off centre.
      const length = (large ? 5.35 + 0.94 : 5.35 - 0.94) * A
      const mid = (5.35 * A - length / 2) * side
      boxes.push(
        new Matrix4()
          .makeBasis(f.x, f.y, f.z)
          .multiply(new Matrix4().makeScale(4.6 * A, length, 2.2 * A))
          .setPosition(point(-0.4 * A, mid)),
      )
      colors.push(BASES[base])
      bars.push([point(-1.9 * A, side * 5.1 * A), strands[s][i]])
    }
  })
  yield
  chain.add(
    many(new BoxGeometry(1, 1, 1), paint('#ffffff', { box: true }), boxes, colors),
    sticks(bars, 0.07, paint(DNA)),
    tube(strands[0], STRAND, paint(STRANDS[0]), 3, 8),
    tube(strands[1], STRAND, paint(STRANDS[1]), 3, 8),
  )

  // Other chains behind the one we follow. Their line keeps clear of it.
  const places: [number, number, number, number][] = [
    [120, 150, -190, 0.35], [-60, -170, -260, -0.5], [420, -140, -210, 0.8], [640, 170, -240, -0.25], [260, 30, -330, 0.1],
    [880, -120, -200, 0.45], [1120, 90, -260, -0.6],
  ]
  const proteinBehind: Matrix4[] = []
  const colorsBehind: string[] = []
  for (const [c, [x, y, z, tilt]] of places.entries()) {
    yield
    const line = (s: number, out = new Vector3()) => {
      chainLine(s * (c % 2 ? -1 : 1) + c * 90, out)
      const bend = new Vector3(s, out.y, out.z * 0.4)
      return out.copy(bend.applyAxisAngle(new Vector3(0, 0, 1), tilt)).add(new Vector3(x, y, z))
    }
    const other = nucleosomes(-22, 22, line)
    const h = histones(other)
    proteinBehind.push(...h.matrices)
    colorsBehind.push(...h.colors)
    chain.add(tube(every(dnaPath(other), 5), radius, plainBehind, 1.5, 5))
  }
  chain.add(many(new IcosahedronGeometry(1, 1), proteinShade, proteinBehind, colorsBehind))

  chain.position.copy(FOCUS).negate()
  const group = new Group().add(chain)
  return {
    name: 'chromatin',
    group,
    unit: NM,
    size: 1200 * NM,
    fades: materials.map((material) => ({ material, stops: [[1.25e-5, 0], [6e-6, 1], [7.5e-9, 1], [3.1e-9, 0]] as [number, number][] })),
  }
}
