// The camera path: one continuous curve through all scenes, in metres from the A–T pair at the end.
import { Vector3 } from 'three'
import {
  chainLine, CHAIN_STEP, CORE_BP, CORE_MIDDLE, FOCUS, HISTONES, LINKER_MIDDLE, PAIR, place, REPEAT_BP, strandPoints, TARGET_ACROSS, TARGET_ALONG, TARGET_AXIS, TARGET_BACK,
  TARGET_CENTRE,
} from './dna.ts'
import { CREST_THICKNESS, MAN, NM, NUCLEUS, UM } from './sizes.ts'

/** The body is turned so that the camera reaches the hip bone from its outer side. */
export const BODY_TURN = (-50 * Math.PI) / 180
const Y = new Vector3(0, 1, 0)
export const inBody = (x: number, y: number, z: number) => new Vector3(x, y, z).applyAxisAngle(Y, BODY_TURN)

/** Where the end of the journey is inside the man, in metres from the floor between his feet: in the middle of the rim of his hip bone, at its thickest point. */
export const HIP = new Vector3(MAN.crestBreadth / 2 - CREST_THICKNESS / 2, MAN.crestHeight - CREST_THICKNESS / 2, 0.035)
/** From the A–T pair to the centre of the nucleus. */
export const NUCLEUS_CENTRE = new Vector3(0, 0, -0.34 * (NUCLEUS / 2))

interface Key {
  /** Distance from the camera to the middle of the picture. */
  distance: number
  /** The middle of the picture, in metres from the pair. */
  look: Vector3
  /** Metres along the chromatin, added to `look`. */
  along?: number
  /** From the middle of the picture to the camera. */
  from: Vector3
  up: Vector3
}

const mix = (a: Vector3, b: Vector3, k: number) => a.clone().multiplyScalar(1 - k).addScaledVector(b, k).normalize()
const nucleosomeCentre = TARGET_CENTRE.clone().sub(FOCUS).multiplyScalar(NM)
export const CHAIN_START = 420 * NM

const degrees = (a: number) => (a * Math.PI) / 180

/** Shows the nucleosome from its back, almost along its edge: both turns of the DNA run past in front, side by side, around the proteins. */
const NUCLEOSOME_FROM = TARGET_AXIS.clone()
  .multiplyScalar(Math.cos(degrees(80)))
  .addScaledVector(TARGET_BACK.clone().applyAxisAngle(TARGET_AXIS, degrees(-12)), Math.sin(degrees(80)))
const NUCLEOSOME_UP = tilted(TARGET_AXIS.clone().projectOnPlane(NUCLEOSOME_FROM).normalize(), NUCLEOSOME_FROM, 14)

/**
 * From the side of the double helix, where no other part of the chain is in the way, and a little from above its base pairs:
 * seen exactly from the side, the two or three hydrogen bonds of a pair would lie behind each other. It rises from left to right.
 */
const HELIX_FROM = new Vector3(0.1, -0.2, 1).projectOnPlane(TARGET_ALONG).normalize().multiplyScalar(Math.cos(degrees(24))).addScaledVector(TARGET_ALONG, Math.sin(degrees(24)))
const HELIX_UP = tilted(TARGET_ALONG, HELIX_FROM, 38)
/** Straight down the helix: the pair lies flat in the picture, turned so that it suits a phone and a wide screen. */
const PAIR_UP = tilted(TARGET_ACROSS, TARGET_ALONG, 50)

/** The direction that has to be up for `line` to rise at this angle in the picture, seen from `from`. */
function tilted(line: Vector3, from: Vector3, angle: number): Vector3 {
  return line.clone().multiplyScalar(Math.sin(degrees(angle))).addScaledVector(from.clone().cross(line), Math.cos(degrees(angle)))
}

export const KEYS: Key[] = [
  { distance: 3.5, look: inBody(-HIP.x, MAN.stature / 2 - HIP.y, 0), from: inBody(0.12, 0.02, 1), up: Y },
  { distance: 0.5, look: inBody(-0.125, 0, 0), from: inBody(0.45, 0.12, 0.9), up: Y },
  { distance: 6.5e-3, look: new Vector3(), from: new Vector3(0.1, 0.07, 1), up: Y },
  { distance: 4.2e-4, look: new Vector3(), from: new Vector3(-0.04, 0.04, 1), up: Y },
  { distance: 3.5e-5, look: new Vector3(0, 0, -1.5 * UM), from: new Vector3(-0.08, 0.05, 1), up: Y },
  { distance: 1.56e-5, look: NUCLEUS_CENTRE, from: new Vector3(0, 0, 1), up: Y },
  { distance: 1.7e-7, look: new Vector3(), along: CHAIN_START, from: new Vector3(0.75, 0.3, 1), up: Y },
  { distance: 2.3e-8, look: nucleosomeCentre, from: NUCLEOSOME_FROM, up: NUCLEOSOME_UP },
  { distance: 1.5e-8, look: new Vector3(), from: HELIX_FROM, up: HELIX_UP },
  { distance: 3.2e-9, look: new Vector3(), from: TARGET_ALONG, up: PAIR_UP },
]
KEYS.forEach((k) => k.from.normalize())

/** From this stop on the camera waits at every stop, as long as its text is there. */
export const RESTS_FROM = 6
/** How long it waits before and after the middle of the text, in stops. */
const REST = [0.29, 0.31]

const smooth = (x: number) => x * x * (3 - 2 * x)
const unit = (x: number) => Math.min(1, Math.max(0, x))

const logs = KEYS.map((k) => Math.log(k.distance))
const gaps = logs.slice(1).map((l, i) => l - logs[i])
/** Slopes that keep the distance shrinking all the way (Fritsch–Carlson, harmonic mean). */
const slopes = logs.map((_, i) => {
  if (i === 0 || i >= RESTS_FROM) return 0
  return (2 * gaps[i - 1] * gaps[i]) / (gaps[i - 1] + gaps[i])
})

/** The stop behind the camera, and how far it is on its way to the next one, 0 to 1. */
export function wayAt(t: number): { i: number; x: number; length: number } {
  const i = Math.min(Math.floor(t), KEYS.length - 2)
  const start = i >= RESTS_FROM ? REST[1] : 0
  const length = 1 - start - (i + 1 >= RESTS_FROM ? REST[0] : 0)
  return { i, x: unit((t - i - start) / length), length }
}

/** t runs from 0 (the body) to KEYS.length - 1 (the pair). */
export function distanceAt(t: number): number {
  const { i, x, length } = wayAt(t)
  const x2 = x * x
  const x3 = x2 * x
  return Math.exp(
    logs[i] * (2 * x3 - 3 * x2 + 1) + slopes[i] * length * (x3 - 2 * x2 + x) + logs[i + 1] * (3 * x2 - 2 * x3) + slopes[i + 1] * length * (x3 - x2),
  )
}

/** While the camera waits it goes slowly around the thing, by this angle to both sides. */
export const SWAY = degrees(8)
const swayAt = (t: number) => SWAY * Math.sin(2 * Math.PI * t) * smooth(unit((t - RESTS_FROM + 0.55) / 0.3))

export interface View {
  distance: number
  look: Vector3
  from: Vector3
  up: Vector3
}

export function viewAt(t: number): View {
  const { i, x } = wayAt(t)
  const a = KEYS[i]
  const b = KEYS[i + 1]
  const k = smooth(x)
  const distance = distanceAt(t)
  // The middle of the picture moves in proportion to the distance, so the target stays in view.
  const look = new Vector3()
    .addScaledVector(a.look, ((1 - k) * distance) / a.distance)
    .addScaledVector(b.look, (k * distance) / b.distance)
  // The way along the chain ends early, so that the detailed DNA appears around the place where the camera stays.
  const early = b.along === undefined ? smooth(unit(x / 0.6)) : k
  const s = ((a.along ?? 0) * (1 - early) + (b.along ?? 0) * early) / NM
  look.addScaledVector(chainLine(s).sub(chainLine(0)), NM)
  const up = mix(a.up, b.up, k)
  const from = mix(a.from, b.from, k)
  up.addScaledVector(from, -up.dot(from)).normalize()
  return { distance, look, from: from.applyAxisAngle(up, swayAt(t)), up }
}

// ---- What has to be in the picture at the stops where the camera waits, as points in metres from the pair.

const chainPoints = () => {
  const middle = Math.round(CHAIN_START / NM / CHAIN_STEP)
  const points: Vector3[] = []
  for (let k = middle - 7; k <= middle + 7; k++) points.push(CORE_MIDDLE.clone().applyMatrix4(place(k, CORE_MIDDLE)))
  return points
}
const nucleosomePoints = () => [...([0, 1] as const).flatMap((s) => strandPoints(s, 0, CORE_BP - 1)), ...HISTONES.flat().filter((_, i) => i % 5 === 0)].map((p) => p.applyMatrix4(place(0, CORE_MIDDLE)))
const helixPoints = () => ([0, 1] as const).flatMap((s) => strandPoints(s, CORE_BP, REPEAT_BP - 1)).map((p) => p.applyMatrix4(place(0, LINKER_MIDDLE)))
export const SUBJECTS: Vector3[][] = [chainPoints(), nucleosomePoints(), helixPoints()]
  .map((points) => points.map((p) => p.clone().sub(FOCUS).multiplyScalar(NM)))
  .concat([PAIR.atoms.map((a) => a.at.clone().multiplyScalar(NM))])
