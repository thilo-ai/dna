// The thread the visitor packs, in nanometres. It is one line of fixed length that is bent, never stretched: straight at first,
// then wound around the histones from the middle of each nucleosome outwards, exactly as measured in 1AOI.
import { Matrix4, Quaternion, Vector3 } from 'three'
import { CORE_BP, CORE_MIDDLE, LINKER_BP, middleAt, REPEAT_BP, RISE_NM } from './dna.ts'
import { DNA_LENGTH, NM, NUCLEUS } from './sizes.ts'
import { screwOf } from './structures.ts'

/** The base pair in the middle of a nucleosome. The thread is packed around the one of nucleosome 0. */
export const DYAD = CORE_BP / 2
/**
 * How far the thread is turned around itself from one nucleosome to the next, and how far it bends back on both sides of the
 * histones, in degrees. Both are made up. They are chosen so that the beads stand apart like on a string, and so that no two
 * parts of the thread run through each other on the way.
 */
const TWIST = 120
const LEAVE = -110
/** The winding does not end sharply: this part of half a nucleosome is on its way from straight to wound. */
const SOFT = 0.25

const UP = new Vector3(0, 1, 0)

/** For every base pair of a nucleosome: how the measured line turns there, seen along the line, and how long the step is. */
const measured = (() => {
  const points = Array.from({ length: CORE_BP + 1 }, (_, i) => middleAt(i))
  const frame = new Quaternion().setFromUnitVectors(UP, points[1].clone().sub(points[0]).normalize())
  const start = new Matrix4().makeRotationFromQuaternion(frame).setPosition(points[0])
  const bends: { axis: Vector3; angle: number; step: number }[] = []
  let dyad = start
  for (let i = 0; i < CORE_BP; i++) {
    const step = points[i + 1].distanceTo(points[i])
    const here = UP.clone().applyQuaternion(frame)
    const next = i + 2 <= CORE_BP ? points[i + 2].clone().sub(points[i + 1]).normalize() : here
    const turn = new Quaternion().setFromUnitVectors(here, next)
    const angle = 2 * Math.acos(Math.min(1, turn.w))
    const axis = angle < 1e-9 ? new Vector3(1, 0, 0) : new Vector3(turn.x, turn.y, turn.z).normalize().applyQuaternion(frame.clone().invert())
    bends.push({ axis, angle, step })
    if (i === DYAD) dyad = new Matrix4().makeRotationFromQuaternion(frame).setPosition(points[i])
    frame.premultiply(turn)
  }
  // The way the wound DNA turns at its two ends, for the DNA that goes on from there.
  const mean = (some: typeof bends) => some.reduce((sum, b) => sum.addScaledVector(b.axis, b.angle), new Vector3()).normalize()
  return { bends, dyad, first: mean(bends.slice(0, 20)), last: mean(bends.slice(-20)) }
})()

export interface Thread {
  /** One repeat, base pair by base pair and one more: the places and the directions of the line, with the chain along y. */
  at: Vector3[]
  turn: Quaternion[]
  /** From one repeat to the next: up by `shift` and around y by `angle`. */
  shift: number
  angle: number
  /** Puts the histones of nucleosome 0 to the middle of its DNA. While `there` is below 1 they are smaller and still on their way. */
  histones(there: number): Matrix4
}

export const unit = (x: number) => Math.min(1, Math.max(0, x))
export const smooth = (x: number) => x * x * (3 - 2 * x)

/** The thread when this much of every nucleosome is wound: 0 is straight, 1 is as measured. */
export function threadAt(wound: number): Thread {
  const at = [new Vector3()]
  const turn = [new Quaternion()]
  const bend = new Quaternion()
  const side = new Quaternion()
  for (let i = 0; i < REPEAT_BP; i++) {
    const frame = turn[i].clone()
    let step = RISE_NM
    if (i < CORE_BP) {
      const { axis, angle, step: own } = measured.bends[i]
      const w = smooth(unit((wound * (1 + SOFT) - Math.abs(i - DYAD) / DYAD) / SOFT))
      step += (own - step) * w
      bend.setFromAxisAngle(axis, angle * w)
    } else {
      bend.setFromAxisAngle(UP, (TWIST * Math.PI) / 180 / LINKER_BP)
      const half = i - CORE_BP < LINKER_BP / 2 ? measured.last : measured.first
      bend.multiply(side.setFromAxisAngle(half, (smooth(unit(wound)) * LEAVE * Math.PI) / 180 / (LINKER_BP / 2)))
    }
    at.push(at[i].clone().addScaledVector(UP.clone().applyQuaternion(frame), step))
    turn.push(frame.multiply(bend).normalize())
  }
  // Turn it so that the line around which the whole chain runs is y, with the middle of nucleosome 0 at the height 0.
  const screw = screwOf(new Matrix4().makeRotationFromQuaternion(turn[REPEAT_BP]).setPosition(at[REPEAT_BP]))
  if (screw.shift < 0) {
    screw.axis.negate()
    screw.shift *= -1
    screw.angle *= -1
  }
  const ahead = new Vector3(1, 0, 0).applyQuaternion(turn[DYAD]).projectOnPlane(screw.axis).normalize()
  const upright = new Matrix4().makeBasis(ahead, screw.axis, ahead.clone().cross(screw.axis)).transpose()
  const middle = screw.at.clone().addScaledVector(screw.axis, at[DYAD].clone().sub(screw.at).dot(screw.axis))
  upright.multiply(new Matrix4().makeTranslation(middle.negate()))
  const rotation = new Quaternion().setFromRotationMatrix(upright)
  for (const p of at) p.applyMatrix4(upright)
  for (const q of turn) q.premultiply(rotation)
  const home = new Matrix4().makeRotationFromQuaternion(turn[DYAD]).setPosition(at[DYAD]).multiply(measured.dyad.clone().invert())
  const centre = CORE_MIDDLE.clone().applyMatrix4(home)
  const out = centre.clone().sub(at[DYAD]).normalize()
  return {
    at,
    turn,
    shift: screw.shift,
    angle: screw.angle,
    histones: (there) =>
      new Matrix4()
        .makeTranslation(centre.clone().addScaledVector(out, 5 * (1 - there)))
        .scale(new Vector3(there, there, there))
        .multiply(new Matrix4().makeTranslation(centre.clone().negate()))
        .multiply(home),
  }
}

// ---- The slider: 0 is a loose thread, 0.5 beads on a string, 1 the full nucleus.

export const BEADS = 0.5
/** Base pairs of the loose thread: three copies of 1BNA. */
export const LOOSE_BP = 36
/** Nucleosomes in the picture when the slider is at the beads. Behind that the chain goes on until it leaves the picture. */
const BEADS_SHOWN = 8

/** How much thread is in the picture, in base pairs, and how much of it is wound. More of it comes in as the camera goes back. */
export function pieceAt(pack: number, most: number): { pairs: number; wound: number } {
  const beads = BEADS_SHOWN * REPEAT_BP
  const pairs = LOOSE_BP * (beads / LOOSE_BP) ** unit((pack - 0.05) / 0.39)
  return {
    pairs: pack <= BEADS ? pairs : beads * ((most * REPEAT_BP) / beads) ** unit((pack - BEADS) / 0.2),
    wound: unit((pack - 0.13) / 0.33),
  }
}

/** A place on the endless chain, `pair` base pairs after the middle of nucleosome 0. */
export function placeAt(thread: Thread, pair: number, at: Vector3, turn: Quaternion) {
  const k = Math.floor((pair + DYAD) / REPEAT_BP)
  const own = pair + DYAD - k * REPEAT_BP
  const i = Math.min(Math.floor(own), REPEAT_BP - 1)
  around.setFromAxisAngle(UP, k * thread.angle)
  at.lerpVectors(thread.at[i], thread.at[i + 1], own - i).applyQuaternion(around)
  at.y += k * thread.shift
  turn.slerpQuaternions(thread.turn[i], thread.turn[i + 1], own - i).premultiply(around)
}
const around = new Quaternion()

/** What the thread takes up at a place of the slider up to the beads: its lowest and highest point and its width around y. */
export function outlineAt(pack: number): { low: number; high: number; radius: number } {
  const { pairs, wound } = pieceAt(pack, BEADS_SHOWN)
  const thread = threadAt(wound)
  const [at, turn] = [new Vector3(), new Quaternion()]
  let [low, high, radius] = [Infinity, -Infinity, 0]
  const steps = Math.ceil(pairs / 3)
  for (let n = 0; n <= steps; n++) {
    placeAt(thread, (n / steps - 0.5) * pairs, at, turn)
    low = Math.min(low, at.y)
    high = Math.max(high, at.y)
    radius = Math.max(radius, Math.hypot(at.x, at.z))
  }
  return { low, high, radius }
}

const beadsNow = (() => {
  const { low, high } = outlineAt(BEADS)
  return { straight: pieceAt(BEADS, BEADS_SHOWN).pairs * RISE_NM * NM, packed: (high - low) * NM }
})()

/**
 * How long the DNA in the picture is when it is stretched out, and how much room it takes now, in metres. Up to the beads both
 * are measured on the model. From there they run on evenly to all the DNA of a cell in its nucleus.
 */
export function lengthsAt(pack: number): { straight: number; packed: number } {
  if (pack <= BEADS) {
    const { low, high } = outlineAt(pack)
    return { straight: pieceAt(pack, BEADS_SHOWN).pairs * RISE_NM * NM, packed: (high - low) * NM }
  }
  const k = (pack - BEADS) / (1 - BEADS)
  return { straight: beadsNow.straight ** (1 - k) * DNA_LENGTH ** k, packed: beadsNow.packed ** (1 - k) * NUCLEUS ** k }
}
