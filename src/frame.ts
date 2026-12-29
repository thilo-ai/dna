// Where in the picture things are shown: beside the text on wide screens, above it on tall ones.
import { Vector3 } from 'three'
import { distanceAt, KEYS, RESTS_FROM, SUBJECTS, SWAY, viewAt, wayAt } from './path.ts'
import { FOV } from './ruler.ts'
import { CELL, MAN, NUCLEUS } from './sizes.ts'

/** A part of the screen in CSS pixels. */
export interface Room {
  left: number
  top: number
  right: number
  bottom: number
}

export interface Frame {
  /** The camera stays this much further away than on the path. */
  further: number
  /** Added to the middle of the picture, in metres, so that the subject is right in it. */
  shift: Vector3
  /** How far the middle of the picture is from the middle of the screen, in pixels to the right and down. */
  x: number
  y: number
}

/** The distance and the place at which all of a stop's subject is inside the free room and in its middle. */
function fit(stop: number, height: number, width: number, room: Room): Frame {
  const { distance, from, up } = KEYS[stop]
  const { look } = viewAt(stop)
  const perUnit = height / 2 / Math.tan((FOV * Math.PI) / 360)
  const top = up.clone().projectOnPlane(from).normalize()
  const right = top.clone().cross(from)
  const shift = new Vector3()
  let further = 1
  const measure = () => {
    // The camera sways while it waits: the subject has to fit all the time.
    const points = [-SWAY, 0, SWAY].flatMap((angle) => {
      const back = from.clone().applyAxisAngle(top, angle)
      const side = top.clone().cross(back)
      return SUBJECTS[stop - RESTS_FROM].map((p) => {
        const v = p.clone().sub(look).sub(shift)
        return new Vector3(v.dot(side), v.dot(top), v.dot(back)).divideScalar(distance)
      })
    })
    return (away: number) => {
      const xs = points.map((p) => p.x / (away - p.z))
      const ys = points.map((p) => p.y / (away - p.z))
      return { near: Math.max(...points.map((p) => p.z)), left: Math.min(...xs), right: Math.max(...xs), bottom: Math.min(...ys), top: Math.max(...ys) }
    }
  }
  // Moving the camera sideways changes what is near more than what is far, so this takes a few rounds.
  for (let round = 0; round < 6; round++) {
    const box = measure()
    let near = box(1000).near + 0.1
    let far = 20
    for (let n = 0; n < 24; n++) {
      further = Math.sqrt(near * far)
      const b = box(further)
      const fits = (b.right - b.left) * perUnit <= room.right - room.left && (b.top - b.bottom) * perUnit <= room.bottom - room.top
      if (fits) far = further
      else near = further
    }
    further = far
    const b = box(further)
    shift.addScaledVector(right, ((b.left + b.right) / 2) * further * distance).addScaledVector(top, ((b.top + b.bottom) / 2) * further * distance)
  }
  return { further, shift, x: (room.left + room.right - width) / 2, y: (room.top + room.bottom - height) / 2 }
}

/** Things that are seen whole before the camera waits: their size in metres, with some space around them. */
const WHOLE: Record<number, number> = { 0: MAN.stature * 1.06, 4: CELL * 1.25, 5: NUCLEUS * 1.14 }

/** One frame per stop. `rooms` are the parts of the screen that the texts leave free. */
export function framesFor(width: number, height: number, rooms: Room[]): Frame[] {
  const aspect = width / height
  return KEYS.map(({ distance }, i) => {
    const room = rooms[i]
    if (i >= RESTS_FROM) return fit(i, height, width, room)
    const usual = { further: Math.max(1, 1.15 / aspect), shift: new Vector3(), x: 0, y: 0 }
    if (aspect >= 0.9) return usual
    // On tall screens the picture is in the middle between the ruler and the text, and far enough away to fit there.
    const across = 2 * distance * Math.tan((FOV * Math.PI) / 360) * ((room.bottom - room.top) / height)
    const whole = (WHOLE[i] ?? 0) / across
    // The man is narrow, so only his height counts.
    return { ...usual, further: i === 0 ? whole : Math.max(usual.further, whole), y: (room.top + room.bottom - height) / 2 }
  })
}

export function frameAt(frames: Frame[], t: number): Frame {
  const { i, x } = wayAt(t)
  const k = x * x * (3 - 2 * x)
  const [a, b] = [frames[i], frames[i + 1]]
  // As on the path itself, places move in proportion to the distance.
  const distance = distanceAt(t)
  const shift = new Vector3().addScaledVector(a.shift, ((1 - k) * distance) / KEYS[i].distance).addScaledVector(b.shift, (k * distance) / KEYS[i + 1].distance)
  return { further: a.further ** (1 - k) * b.further ** k, shift, x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }
}
