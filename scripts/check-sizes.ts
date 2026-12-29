// Checks the built scenes against the sizes in src/sizes.ts, and the ruler against a real camera.
import { Box3, InstancedMesh, Matrix4, Mesh, PerspectiveCamera, SphereGeometry, Vector3 } from 'three'
import { CHAIN_STEP, dnaPath, FOCUS, lengthOf, LINKER_LENGTH, nucleosomes, onCore, PAIR, pairFrames, TARGET_OUT } from '../src/dna.ts'
import { distanceAt, KEYS, viewAt } from '../src/path.ts'
import { FOV, metresPerPixel, ticks } from '../src/ruler.ts'
import { body } from '../src/scenes/body.ts'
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
for (const [scene, wanted] of [[finish(cell()), size.CELL], [finish(nucleus()), size.NUCLEUS]] as const) {
  let width = 0
  scene.group.traverse((o) => {
    if (o instanceof Mesh && !(o instanceof InstancedMesh) && o.geometry instanceof SphereGeometry) width = 2 * o.geometry.parameters.radius * scene.unit
  })
  check(`${scene.name}, width in m`, width, wanted, wanted * 1e-6)
}

const NM = size.NM
const row = nucleosomes(-3, 3)
const path = dnaPath(row)
check('base pairs per nucleosome', path.length / 7, (7 * size.CORE_BP + 6 * size.LINKER_BP) / 7, 0.5)
check('rise per base pair in nm', lengthOf(path) / (path.length - 1), size.RISE / NM, 0.003)
const core = row[3]
const first = onCore(core, -20)
const later = onCore(core, 20)
const from = (p: Vector3) => p.clone().sub(core.centre)
const flat = (p: Vector3) => from(p).addScaledVector(core.axis, -from(p).dot(core.axis))
check('radius of the wrap in nm', flat(first).length(), size.WRAP_RADIUS / NM, 1e-6)
// Left-handed: turning counter-clockwise around the axis goes down along it.
const turn = flat(onCore(core, 0)).cross(flat(onCore(core, 1))).dot(core.axis)
check('wrap is left-handed (-1)', Math.sign(turn * from(later).sub(from(first)).dot(core.axis)), -1, 0)
const frames = pairFrames(path, 100, TARGET_OUT)
const twist = frames[100].x.clone().cross(frames[101].x).dot(frames[100].z)
check('helix is right-handed, degrees per base pair', (Math.asin(twist) * 180) / Math.PI, 360 / size.BP_PER_TURN, 1.5)
check('linker length in nm', LINKER_LENGTH, 17, 1e-6)
check('focus is on the DNA, distance in nm', Math.min(...path.map((p) => p.distanceTo(FOCUS))), 0, 0.2)

const atom = (base: string, name: string) => new Vector3(...PAIR.atoms.find((a) => a.base === base && a.name === name)!.at)
check('A–T: C1′ to C1′ in nm', atom('A', "C1'").distanceTo(atom('T', "C1'")) / 10, 1.07, 0.005)
check('A–T: N1 to N3 in nm', atom('A', 'N1').distanceTo(atom('T', 'N3')) / 10, 0.29, 0.01)
check('A–T: N6 to O4 in nm', atom('A', 'N6').distanceTo(atom('T', 'O4')) / 10, 0.3, 0.01)
check('A–T: number of atoms', PAIR.atoms.length, 30, 0)
const lengths = PAIR.bonds.map(([a, b]) => new Vector3(...PAIR.atoms[a].at).distanceTo(new Vector3(...PAIR.atoms[b].at)))
check('A–T: shortest bond in nm', Math.min(...lengths) / 10, 0.101, 0.001)
check('A–T: longest bond in nm', Math.max(...lengths) / 10, 0.149, 0.004)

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
