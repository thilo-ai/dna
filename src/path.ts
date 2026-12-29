// The camera path: one continuous curve through all scenes, in metres from the A–T pair at the end.
import { Vector3 } from 'three'
import { CHAIN_STEP, chainLine, TARGET_ALONG, TARGET_AXIS, TARGET_CENTRE, TARGET_OUT, FOCUS } from './dna.ts'
import { MAN, NM, NUCLEUS, UM } from './sizes.ts'

/** The body is turned so that the camera reaches the hip bone from its outer side. */
export const BODY_TURN = (-50 * Math.PI) / 180
const Y = new Vector3(0, 1, 0)
export const inBody = (x: number, y: number, z: number) => new Vector3(x, y, z).applyAxisAngle(Y, BODY_TURN)

/** Where the end of the journey is inside the man, in metres from the floor between his feet. */
export const HIP = new Vector3(MAN.crestBreadth / 2 - 0.00845, MAN.crestHeight - 0.00845, 0.035)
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
export const CHAIN_START = 100 * CHAIN_STEP * NM

export const KEYS: Key[] = [
  { distance: 3.5, look: inBody(-HIP.x, MAN.stature / 2 - HIP.y, 0), from: inBody(0.12, 0.02, 1), up: Y },
  { distance: 0.5, look: inBody(-0.125, 0, 0), from: inBody(0.45, 0.12, 0.9), up: Y },
  { distance: 6.5e-3, look: new Vector3(), from: new Vector3(0.1, 0.07, 1), up: Y },
  { distance: 4.2e-4, look: new Vector3(), from: new Vector3(-0.04, 0.04, 1), up: Y },
  { distance: 3.5e-5, look: new Vector3(0, 0, -1.5 * UM), from: new Vector3(-0.08, 0.05, 1), up: Y },
  { distance: 1.56e-5, look: NUCLEUS_CENTRE, from: new Vector3(0, 0, 1), up: Y },
  { distance: 2.6e-7, look: new Vector3(), along: CHAIN_START, from: new Vector3(0.75, 0.3, 1), up: Y },
  { distance: 2.7e-8, look: nucleosomeCentre, from: mix(TARGET_OUT, TARGET_AXIS, 0.52), up: mix(TARGET_AXIS, TARGET_OUT, 0.1) },
  { distance: 1.15e-8, look: new Vector3(), from: mix(TARGET_OUT, TARGET_AXIS, 0.12), up: TARGET_AXIS },
  // Straight down the helix, with the pair lying level: up is the side of the major groove.
  { distance: 2.3e-9, look: TARGET_OUT.clone().multiplyScalar(-0.03 * NM), from: TARGET_ALONG, up: TARGET_OUT },
]
KEYS.forEach((k) => k.from.normalize())

const smooth = (x: number) => x * x * (3 - 2 * x)

const logs = KEYS.map((k) => Math.log(k.distance))
const gaps = logs.slice(1).map((l, i) => l - logs[i])
/** Slopes that keep the distance shrinking all the way (Fritsch–Carlson, harmonic mean). */
const slopes = logs.map((_, i) => {
  if (i === 0 || i === logs.length - 1) return 0
  return (2 * gaps[i - 1] * gaps[i]) / (gaps[i - 1] + gaps[i])
})

/** t runs from 0 (the body) to KEYS.length - 1 (the pair). */
export function distanceAt(t: number): number {
  const i = Math.min(Math.floor(t), KEYS.length - 2)
  const x = t - i
  const x2 = x * x
  const x3 = x2 * x
  return Math.exp(
    logs[i] * (2 * x3 - 3 * x2 + 1) + slopes[i] * (x3 - 2 * x2 + x) + logs[i + 1] * (3 * x2 - 2 * x3) + slopes[i + 1] * (x3 - x2),
  )
}

export interface View {
  distance: number
  look: Vector3
  from: Vector3
  up: Vector3
}

export function viewAt(t: number): View {
  const i = Math.min(Math.floor(t), KEYS.length - 2)
  const a = KEYS[i]
  const b = KEYS[i + 1]
  const k = smooth(t - i)
  const distance = distanceAt(t)
  // The middle of the picture moves in proportion to the distance, so the target stays in view.
  const look = new Vector3()
    .addScaledVector(a.look, ((1 - k) * distance) / a.distance)
    .addScaledVector(b.look, (k * distance) / b.distance)
  const s = ((a.along ?? 0) * (1 - k) + (b.along ?? 0) * k) / NM
  look.addScaledVector(chainLine(s).sub(chainLine(0)), NM)
  const from = mix(a.from, b.from, k)
  const up = mix(a.up, b.up, k)
  return { distance, look, from, up: up.addScaledVector(from, -up.dot(from)).normalize() }
}
