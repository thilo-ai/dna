// The two measured structures from the Protein Data Bank, in nanometres, and what is needed to lay one over the other.
// 1AOI: nucleosome core particle, Luger, Mäder, Richmond, Sargent and Richmond, Nature 389, 1997.
// 1BNA: B-DNA dodecamer, Drew, Wing, Takano, Broka, Tanaka, Itakura and Dickerson, PNAS 78, 1981.
import { Matrix4, Quaternion, Vector3 } from 'three'
import nucleosomeFile from '../data/1AOI.pdb'
import helixFile from '../data/1BNA.pdb'

export type Letter = 'A' | 'C' | 'G' | 'T'
export type Element = 'C' | 'N' | 'O' | 'P'

export interface Residue {
  chain: string
  number: number
  /** As in the file: DA, DC, DG and DT for DNA, three letters for protein. */
  name: string
  atoms: Map<string, Vector3>
}

function read(text: string): Residue[] {
  return text.split('\n').map((line) => {
    const [head, ...atoms] = line.split('|')
    const [chain, number, name] = head.split(' ')
    return {
      chain,
      number: Number(number),
      name,
      atoms: new Map(
        atoms.map((atom) => {
          const [label, x, y, z] = atom.split(' ')
          return [label, new Vector3(Number(x), Number(y), Number(z)).multiplyScalar(0.1)]
        }),
      ),
    }
  })
}

/** Two residues that face each other. The first one is on the strand that is read forwards. */
export type Pair = [Residue, Residue]

function pairs(residues: Residue[], one: string, two: string): Pair[] {
  const back = residues.filter((r) => r.chain === two).reverse()
  return residues.filter((r) => r.chain === one).map((r, i) => [r, back[i]])
}

const nucleosome = read(nucleosomeFile)
/** 146 base pairs, wound around the histones. */
export const CORE_PAIRS = pairs(nucleosome, 'I', 'J')
/** The eight histones. Two each of H3 (A, E), H4 (B, F), H2A (C, G) and H2B (D, H). */
export const HISTONE_CHAINS = [...'ABCDEFGH'].map((chain) => nucleosome.filter((r) => r.chain === chain).flatMap((r) => [...r.atoms.values()]))
/** 12 base pairs of plain double helix. */
export const HELIX_PAIRS = pairs(read(helixFile), 'A', 'B')

export const letter = (r: Residue) => r.name[1] as Letter
export const middleOf = ([a, b]: Pair) => a.atoms.get("C1'")!.clone().add(b.atoms.get("C1'")!).multiplyScalar(0.5)

export function moved(pair: Pair, by: Matrix4): Pair {
  return pair.map((r) => ({ ...r, atoms: new Map([...r.atoms].map(([name, at]) => [name, at.clone().applyMatrix4(by)])) })) as Pair
}

/** The turn and shift that lays the points `from` over the points `to` with the smallest squared error (Horn 1987). */
export function lay(from: Vector3[], to: Vector3[]): Matrix4 {
  const middle = (points: Vector3[]) => points.reduce((s, p) => s.add(p), new Vector3()).divideScalar(points.length)
  const [a, b] = [middle(from), middle(to)]
  const s = [0, 1, 2].map((r) => [0, 1, 2].map((c) => from.reduce((sum, p, i) => sum + (p.getComponent(r) - a.getComponent(r)) * (to[i].getComponent(c) - b.getComponent(c)), 0)))
  const [[xx, xy, xz], [yx, yy, yz], [zx, zy, zz]] = s
  const n = [
    [xx + yy + zz, yz - zy, zx - xz, xy - yx],
    [yz - zy, xx - yy - zz, xy + yx, zx + xz],
    [zx - xz, xy + yx, yy - xx - zz, yz + zy],
    [xy - yx, zx + xz, yz + zy, zz - xx - yy],
  ]
  // The best turn is the eigenvector with the largest eigenvalue. The shift makes all of them positive.
  const shift = n.flat().reduce((sum, x) => sum + Math.abs(x), 0)
  let q = [1, 0.1, 0.2, 0.3]
  for (let k = 0; k < 3000; k++) {
    const next = n.map((row, i) => row.reduce((sum, x, j) => sum + x * q[j], shift * q[i]))
    const length = Math.hypot(...next)
    q = next.map((x) => x / length)
  }
  const turn = new Quaternion(q[1], q[2], q[3], q[0])
  return new Matrix4().compose(b.sub(a.applyQuaternion(turn)), turn, new Vector3(1, 1, 1))
}

/** Every rigid movement is a turn around one line and a shift along it. */
export interface Screw {
  axis: Vector3
  /** A point on the line. */
  at: Vector3
  angle: number
  shift: number
}

export function screwOf(m: Matrix4): Screw {
  const q = new Quaternion().setFromRotationMatrix(m)
  if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w)
  const axis = new Vector3(q.x, q.y, q.z).normalize()
  const angle = 2 * Math.acos(Math.min(1, q.w))
  const move = new Vector3().setFromMatrixPosition(m)
  const shift = move.dot(axis)
  const flat = move.addScaledVector(axis, -shift)
  const at = flat.clone().multiplyScalar(0.5).add(axis.clone().cross(flat).multiplyScalar(0.5 / Math.tan(angle / 2)))
  return { axis, at, angle, shift }
}

export function turnAround(at: Vector3, axis: Vector3, angle: number): Matrix4 {
  return new Matrix4()
    .makeRotationAxis(axis, angle)
    .setPosition(at.clone().sub(at.clone().applyAxisAngle(axis, angle)))
}
