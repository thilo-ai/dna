// How the model after the journey is shown: how it is held, how far away the camera is, and where its handles are.
import type { Room } from './frame.ts'
import { BEADS, outlineAt, smooth, unit } from './pack.ts'
import { FOV } from './ruler.ts'
import { HELIX, NM, NUCLEUS } from './sizes.ts'

export interface Posture {
  /** The slider: 0 is a loose thread, 0.5 beads on a string, 1 the full nucleus. */
  pack: number
  /** How far the two strands are pulled apart, 0 to 1. */
  open: number
  /** The turn around the length of the model and the lean towards the visitor. */
  yaw: number
  pitch: number
}

/** Where the two strands can be held, in CSS pixels: `away` to both sides of (x, y), in the direction (right, down). */
export interface Handles {
  x: number
  y: number
  right: number
  down: number
  away: number
  /** By how many pixels a strand moves from closed to fully pulled apart. */
  pull: number
}

/** Room beside the open strands for the handles, in pixels. */
const HANDLE = 58
/** What the strands need to both sides of the middle when they are fully apart, in nanometres. */
const OPEN_WIDTH = 3.6

/** The model stands nearly upright on tall screens and leans on wide ones. In radians. */
export const tiltFor = (width: number, height: number) => ((width / height < 0.9 ? 8 : 22) * Math.PI) / 180

const STEPS = 100
/** The size of the model at every place of the slider up to the beads. It does not depend on the screen. */
const outlines = Array.from({ length: STEPS + 1 }, (_, i) => outlineAt((i / STEPS) * BEADS))

/** For every place of the slider, how far away the camera has to be so that the whole model is in the free part of the screen. */
export function modelDistances(height: number, room: Room, tilt: number): (pack: number) => number {
  const perUnit = height / 2 / Math.tan((FOV * Math.PI) / 360)
  const [halfWidth, halfHeight] = [(room.right - room.left) / 2, (room.bottom - room.top) / 2]
  const fits = (length: number, radius: number, margin: number) =>
    radius +
    perUnit * Math.max((length * Math.cos(tilt) + radius * Math.sin(tilt)) / halfHeight, (length * Math.sin(tilt) + radius * Math.cos(tilt)) / Math.max(40, halfWidth - margin))
  const needed = outlines.map(({ low, high, radius }, i) => {
    const loose = 1 - smooth(unit(i / STEPS / 0.3))
    const thick = HELIX / NM / 2 + 0.4
    return Math.log(fits(Math.max(-low, high) + thick, Math.max(radius + thick, OPEN_WIDTH * loose), HANDLE * loose))
  })
  // The camera only ever goes back, and softly.
  const most = needed.map((_, i) => Math.max(...needed.slice(0, i + 1)))
  const soft = most.map((_, i) => {
    let [sum, count] = [0, 0]
    for (let j = i; j <= i + 12; j++, count++) sum += most[Math.min(j, STEPS)]
    return sum / count
  })
  const radius = (NUCLEUS / 2) * 1.03
  const last = Math.log(radius * Math.hypot(1, perUnit / Math.min(halfWidth, halfHeight)))
  const beads = soft[STEPS] + Math.log(NM)
  return (pack) => {
    if (pack >= BEADS) return Math.exp(beads + ((last - beads) * (pack - BEADS)) / (1 - BEADS))
    const at = (pack / BEADS) * STEPS
    const i = Math.min(Math.floor(at), STEPS - 1)
    return Math.exp(soft[i] + (soft[i + 1] - soft[i]) * (at - i)) * NM
  }
}
