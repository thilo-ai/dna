// Checks the built scenes against the sizes in src/sizes.ts, and the ruler against a real camera.
import { Box3, InstancedMesh, Matrix4, Mesh, PerspectiveCamera, Quaternion, SphereGeometry, Vector3 } from 'three'
import {
  BP_PER_TURN, CHAIN_STEP, CORE_BP, CORE_MIDDLE, FOCUS, LINKER_BP, LINKER_MIDDLE, middleAt, PAIR, place, REPEAT, REPEAT_BP, RISE_NM, strand, TARGET, TARGET_AXIS,
} from '../src/dna.ts'
import { CORE_PAIRS, HELIX_PAIRS, letter, middleOf } from '../src/structures.ts'
import { frameAt, framesFor, type Room } from '../src/frame.ts'
import { BEADS, lengthsAt, outlineAt, pieceAt, placeAt, threadAt } from '../src/pack.ts'
import { modelDistances, tiltFor } from '../src/posture.ts'
import { distanceAt, KEYS, RESTS_FROM, SUBJECTS, viewAt } from '../src/path.ts'
import { FOV, metresPerPixel, ticks } from '../src/ruler.ts'
import { body, rimOf, vertebrae } from '../src/scenes/body.ts'
import { cell } from '../src/scenes/cell.ts'
import { finish } from '../src/scenes/kit.ts'
import { nucleus } from '../src/scenes/nucleus.ts'
import * as size from '../src/sizes.ts'

let failed = 0
function check(name: string, value: number, wanted: number, tolerance: number) {
  const ok = Math.abs(value - wanted) <= tolerance
  if (!ok) failed++
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: ${value.toPrecision(5)} (wanted ${wanted.toPrecision(5)})`)
}

// Sizes, measured on the finished geometry.
const man = finish(body())
const box = new Box3().setFromObject(man.group.children[0].children[0], true)
check('man, height in m', box.max.y - box.min.y, size.MAN.stature, 0.012)
const rim = new Box3().setFromObject(man.group.children[0].children[1], true)
check('hip bone rim, top above the floor in m', rim.max.y + size.MAN.crestHeight - size.CREST_THICKNESS / 2, size.MAN.crestHeight, 0.002)
const thickness = rimOf(1).rim
check('hip bone rim, thickest in mm', Math.max(...thickness) / size.MM, size.CREST_THICKNESS / size.MM, 0.01)
check('hip bone rim, thinnest in mm', Math.min(...thickness) / size.MM, Math.min(...size.RIM_PROFILE) / size.MM, 0.2)
check('vertebrae', vertebrae().length, 24, 0)
for (const [scene, wanted] of [[finish(cell()), size.CELL], [finish(nucleus()), size.NUCLEUS]] as const) {
  let width = 0
  scene.group.traverse((o) => {
    if (o instanceof Mesh && !(o instanceof InstancedMesh) && o.geometry instanceof SphereGeometry) width = 2 * o.geometry.parameters.radius * scene.unit
  })
  check(`${scene.name}, width in m`, width, wanted, wanted * 1e-6)
}

// The measured structures, and the chain built from them. Lengths in nanometres.
check('1AOI, base pairs', CORE_BP, 146, 0)
check('1BNA repeated, base pairs', LINKER_BP, 48, 0)
const partner = { A: 'T', T: 'A', C: 'G', G: 'C' }
check('pairs that do not match', REPEAT.filter(([a, b]) => partner[letter(a)] !== letter(b)).length, 0, 0)
check('1BNA, rise per base pair in nm', RISE_NM, 0.334, 0.002)
check('1BNA, base pairs per turn, right-handed', BP_PER_TURN, 10, 0.1)

const here = place(0, CORE_MIDDLE)
const wound = REPEAT.slice(0, CORE_BP).map((p) => middleOf(p).applyMatrix4(here))
const centre = wound.reduce((s, p) => s.add(p), new Vector3()).divideScalar(CORE_BP)
const flat = wound.map((p) => p.clone().sub(centre).projectOnPlane(TARGET_AXIS))
check('1AOI, radius of the coil in nm', flat.slice(9, 137).reduce((s, p) => s + p.length(), 0) / 128, 4.12, 0.02)
let turned = 0
for (let i = 1; i < CORE_BP; i++) turned += Math.atan2(flat[i - 1].clone().cross(flat[i]).dot(TARGET_AXIS), flat[i - 1].dot(flat[i]))
check('1AOI, turns of the DNA around the histones, counted from base pair to base pair', Math.abs(turned) / (2 * Math.PI), 1.8, 0.06)
const outer = REPEAT.slice(0, CORE_BP)
  .flatMap((pair) => pair.flatMap((r) => [...r.atoms.values()].map((p) => p.clone().applyMatrix4(here).sub(centre).projectOnPlane(TARGET_AXIS))))
  .filter((p) => p.length() > 4.8)
let widest = 0
outer.forEach((p, i) => {
  for (let j = i + 1; j < outer.length; j++) widest = Math.max(widest, p.distanceTo(outer[j]))
})
check('1AOI, width across the outermost atoms of the DNA in nm', widest, 11.3, 0.1)
check('1AOI, the coil is left-handed (-1)', Math.sign(turned * wound[CORE_BP - 1].clone().sub(wound[0]).dot(TARGET_AXIS)), -1, 0)

// Moving the pieces must not change them: compare distances between atoms with those in the files.
let changed = 0
REPEAT.forEach((pair, i) => {
  const from = i < CORE_BP ? CORE_PAIRS[i] : HELIX_PAIRS[(i - CORE_BP) % 12]
  const [a, b] = pair.map((r) => r.atoms.get("C1'")!.clone().applyMatrix4(place(3, i < CORE_BP ? CORE_MIDDLE : LINKER_MIDDLE)))
  changed = Math.max(changed, Math.abs(a.distanceTo(b) - from[0].atoms.get("C1'")!.distanceTo(from[1].atoms.get("C1'")!)))
})
check('largest change of a measured distance in nm', changed, 0, 1e-9)
for (const s of [0, 1] as const) {
  const line = strand(s, CORE_BP - 3, REPEAT_BP + 3, 1)
  const steps = line.slice(1).map((p, i) => p.distanceTo(line[i]))
  check(`strand ${s + 1}, shortest step across the joints in nm`, Math.min(...steps), 0.65, 0.2)
  check(`strand ${s + 1}, longest step across the joints in nm`, Math.max(...steps), 0.75, 0.2)
}
const points = (k: number) => REPEAT.map((p, i) => middleOf(p).applyMatrix4(place(k, i < CORE_BP ? CORE_MIDDLE : LINKER_MIDDLE)))
let nearest = Infinity
for (let k = 1; k <= 4; k++) {
  const [one, two] = [points(0), points(k)]
  one.forEach((p, i) => two.forEach((q, j) => {
    if (k * REPEAT_BP + j - i > 40) nearest = Math.min(nearest, p.distanceTo(q))
  }))
}
// Two double helices touch at about 2. The turns of the coil itself are 2.4 to 2.8 apart.
check('closest two parts of the chain, middle to middle in nm', nearest, 2.5, 0.3)
// The straight chain: how wide its zigzag is, and how much shorter than the DNA in it.
const straight = (s: number, out = new Vector3()) => out.set(s, 0, 0)
let fromAxis = 0
REPEAT.forEach((pair, i) => {
  const moved = place(0, i < CORE_BP ? CORE_MIDDLE : LINKER_MIDDLE, straight)
  for (const r of pair)
    for (const p of r.atoms.values()) {
      const q = p.clone().applyMatrix4(moved)
      fromAxis = Math.max(fromAxis, Math.hypot(q.y, q.z))
    }
})
check('chain: width of the zigzag across its outermost atoms in nm', 2 * fromAxis, 33.9, 0.3)
check('chain: times shorter than the DNA in it', (REPEAT_BP * RISE_NM) / CHAIN_STEP, 8.3, 0.1)
const end = middleOf(REPEAT[TARGET]).applyMatrix4(place(0, LINKER_MIDDLE))
check('the journey ends on the DNA, distance in nm', end.distanceTo(FOCUS), 0, 0.3)

const atom = (base: string, name: string) => PAIR.atoms.find((a) => a.base === base && a.name === name)!.at
check('A–T: number of atoms', PAIR.atoms.length, 41, 0)
check('A–T: number of bonds', PAIR.bonds.length, 44, 0)
check('A–T: C1′ to C1′ in nm', atom('A', "C1'").distanceTo(atom('T', "C1'")), 1.044, 0.001)
check('A–T: N1 to N3 in nm', atom('A', 'N1').distanceTo(atom('T', 'N3')), 0.27, 0.001)
check('A–T: N6 to O4 in nm', atom('A', 'N6').distanceTo(atom('T', 'O4')), 0.291, 0.001)

// The ruler: put two points as far apart as the ruler says, and see where a real camera shows them.
const [width, height] = [1440, 810]
let worst = 0
let largestJump = 0
let previous = viewAt(0)
const steps = 1800
for (let i = 0; i <= steps; i++) {
  const t = (i / steps) * (KEYS.length - 1)
  const view = viewAt(t)
  const unit = view.distance
  const camera = new PerspectiveCamera(FOV, width / height, 0.02, 6000)
  camera.quaternion.setFromRotationMatrix(new Matrix4().lookAt(view.from, new Vector3(), view.up))
  camera.updateMatrixWorld()
  const perPixel = metresPerPixel(view.distance, height)
  const right = new Vector3(1, 0, 0).applyQuaternion(camera.quaternion)
  const middle = view.from.clone().negate()
  for (const mark of ticks(perPixel, 300)) {
    const p = middle.clone().addScaledVector(right, (mark.px * perPixel) / unit).project(camera)
    worst = Math.max(worst, Math.abs((p.x * width) / 2 - mark.px))
  }
  if (i && distanceAt(t) > previous.distance * (1 + 1e-9)) worst = Infinity
  largestJump = Math.max(largestJump, view.from.distanceTo(previous.from), Math.abs(Math.log(view.distance / previous.distance)))
  largestJump = Math.max(largestJump, view.look.distanceTo(previous.look) / view.distance / 4)
  previous = view
}
check('ruler against the camera, worst error in pixels', worst, 0, 0.01)
check('largest jump between two of 1800 steps', largestJump, 0, 0.05)
// At the stops where the camera waits, all of the subject has to be inside the free part of the screen, the whole time.
for (const [w, h, room] of [
  [1440, 810, { left: 425, top: 28, right: 1412, bottom: 690 }],
  [1024, 768, { left: 380, top: 28, right: 996, bottom: 650 }],
  [390, 844, { left: 16, top: 115, right: 374, bottom: 480 }],
  [360, 640, { left: 14, top: 112, right: 346, bottom: 260 }],
] as [number, number, Room][]) {
  const frames = framesFor(w, h, KEYS.map(() => room))
  let outside = 0
  for (let stop = RESTS_FROM; stop < KEYS.length; stop++)
    for (let t = stop - 0.28; t <= Math.min(stop + 0.3, KEYS.length - 1); t += 0.02) {
      const [view, frame] = [viewAt(t), frameAt(frames, t)]
      const distance = view.distance * frame.further
      const eye = view.look.clone().add(frame.shift).addScaledVector(view.from, distance)
      const camera = new PerspectiveCamera(FOV, w / h, 0.02, 6000)
      camera.setViewOffset(w, h, -frame.x, -frame.y, w, h)
      camera.quaternion.setFromRotationMatrix(new Matrix4().lookAt(view.from, new Vector3(), view.up))
      camera.updateMatrixWorld()
      for (const point of SUBJECTS[stop - RESTS_FROM]) {
        const p = point.clone().sub(eye).divideScalar(distance).project(camera)
        const [x, y] = [((p.x + 1) / 2) * w, ((1 - p.y) / 2) * h]
        outside = Math.max(outside, room.left - x, x - room.right, room.top - y, y - room.bottom)
      }
    }
  check(`subjects outside the free part of a ${w} × ${h} screen, in pixels`, outside, 0, 3)
}
// The model after the journey: the thread is bent, not stretched, and never runs through itself.
let stretched = 0
let closest = Infinity
for (let pack = 0; pack <= BEADS + 1e-9; pack += 0.01) {
  const { pairs, wound } = pieceAt(pack, 60)
  const thread = threadAt(wound)
  for (let i = 0; i < REPEAT_BP; i++) stretched = Math.max(stretched, Math.abs(thread.at[i].distanceTo(thread.at[i + 1]) / RISE_NM - 1))
  const line = Array.from({ length: Math.floor(pairs / 3) }, (_, n) => {
    const at = new Vector3()
    placeAt(thread, n * 3 - pairs / 2, at, new Quaternion())
    return at
  })
  line.forEach((p, i) => {
    for (let j = i + 14; j < line.length; j++) closest = Math.min(closest, p.distanceTo(line[j]))
  })
}
check('model: largest change of a step along the thread', stretched, 0, 0.12)
check('model: closest two parts of the thread while it is packed, in nm', closest, 2.4, 0.4)
const beads = threadAt(1)
const [first, last] = [new Vector3(), new Vector3()]
placeAt(beads, -60, first, new Quaternion())
placeAt(beads, 60, last, new Quaternion())
check('model: wound as in 1AOI, distance across the coil in nm', first.distanceTo(last), middleAt(CORE_BP / 2 - 60).distanceTo(middleAt(CORE_BP / 2 + 60)), 0.01)
check('model: length at the end of the slider in m', lengthsAt(1).straight, size.DNA_LENGTH, 1e-9)
check('model: size at the end of the slider in m', lengthsAt(1).packed, size.NUCLEUS, 1e-15)
check('model: beads on a string, times shorter', lengthsAt(BEADS).straight / lengthsAt(BEADS).packed, 4.4, 0.1)
for (const pack of [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.75, 1]) {
  const { straight, packed } = lengthsAt(pack)
  console.log(`     slider ${pack}: ${(straight * 1e9).toPrecision(3)} nm of thread, size ${(packed * 1e9).toPrecision(3)} nm, ${(straight / packed).toPrecision(3)} times shorter`)
}
for (const [w, h, room] of [
  [1440, 810, { left: 425, top: 28, right: 1412, bottom: 690 }],
  [390, 844, { left: 16, top: 115, right: 374, bottom: 480 }],
] as [number, number, Room][]) {
  const tilt = tiltFor(w, h)
  const distance = modelDistances(h, room, tilt)
  let [outside, back] = [0, 0]
  for (let pack = 0; pack <= 1; pack += 0.01) {
    if (pack) back = Math.max(back, distance(pack - 0.01) / distance(pack))
    if (pack > BEADS) continue
    const { low, high, radius } = outlineAt(pack)
    for (const y of [low, high])
      for (const x of [-radius, radius]) {
        const [across, up] = [x * Math.cos(tilt) + y * Math.sin(tilt), y * Math.cos(tilt) - x * Math.sin(tilt)]
        const perPixel = metresPerPixel(distance(pack), h) / 1e-9
        outside = Math.max(outside, Math.abs(across) / perPixel - (room.right - room.left) / 2, Math.abs(up) / perPixel - (room.bottom - room.top) / 2)
      }
  }
  check(`model outside the free part of a ${w} × ${h} screen, in pixels`, outside, 0, 0.5)
  check('model: the camera only goes back (at most 1)', Math.min(back, 1), back, 1e-9)
}
for (const mpp of [1e-3, 4e-6, 3e-9, 2e-12]) {
  const labels = ticks(mpp, 300).filter((t) => t.label && t.label !== '0')
  const units: Record<string, number> = { m: 1, cm: 1e-2, mm: 1e-3, µm: 1e-6, nm: 1e-9 }
  const [number, unit] = labels[labels.length - 1].label!.split(' ')
  check(`ruler label at ${mpp} m per pixel`, Number(number) * units[unit], labels[labels.length - 1].px * mpp, mpp * 0.01)
}
console.log(`chain step ${CHAIN_STEP.toFixed(2)} nm`)
if (failed) {
  console.error(`${failed} checks failed`)
  process.exit(1)
}
