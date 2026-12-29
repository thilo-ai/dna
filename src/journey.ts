import { DirectionalLight, HemisphereLight, Matrix4, PerspectiveCamera, Quaternion, Scene as World, Vector3, WebGLRenderer } from 'three'
import { FOV } from './ruler.ts'
import { viewAt } from './path.ts'
import { opacityAt, type Scene } from './scenes/kit.ts'
import { body } from './scenes/body.ts'
import { bone } from './scenes/bone.ts'
import { marrow } from './scenes/marrow.ts'
import { cell } from './scenes/cell.ts'
import { nucleus } from './scenes/nucleus.ts'
import { chromatin } from './scenes/chromatin.ts'
import { pair } from './scenes/pair.ts'

export interface Journey {
  resize(width: number, height: number): void
  /** Draws the picture at t and answers how far the middle of the picture is, in metres. */
  draw(t: number): number
  dispose(): void
}

/** From large to small. Every scene is built around the same point: the A–T pair at the end. */
export const buildScenes = (): Scene[] => [body(), bone(), marrow(), cell(), nucleus(), chromatin(), pair()]

export function createJourney(canvas: HTMLCanvasElement): Journey {
  const renderer = new WebGLRenderer({ canvas, antialias: true })
  renderer.setClearColor('#07070c')
  const world = new World()
  const camera = new PerspectiveCamera(FOV, 1, 0.02, 6000)
  const sun = new DirectionalLight('#ffffff', 2.3)
  world.add(new HemisphereLight('#ffffff', '#6b6b86', 1.5), sun, sun.target)
  const scenes = buildScenes()
  for (const s of scenes) world.add(s.group)

  let height = 1
  let narrow = 1
  const turn = new Matrix4()
  const upright = new Quaternion()
  const origin = new Vector3()

  return {
    resize(width, h) {
      height = h
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
      renderer.setSize(width, h, false)
      camera.aspect = width / h
      // On tall screens the camera stays further back, so the width still fits.
      narrow = Math.max(1, 1.15 / camera.aspect)
      // Leave room for the text at the bottom of tall screens. This moves the picture without scaling it.
      if (camera.aspect < 0.9) camera.setViewOffset(width, h, 0, h * 0.13, width, h)
      else camera.clearViewOffset()
      camera.updateProjectionMatrix()
    },
    draw(t) {
      const view = viewAt(t)
      const distance = view.distance * narrow
      const eye = view.look.clone().addScaledVector(view.from, distance)
      turn.lookAt(view.from, origin, view.up)
      camera.quaternion.setFromRotationMatrix(turn)
      sun.position.set(-0.55, 0.8, 1).applyQuaternion(upright.copy(camera.quaternion))

      // The camera stays at zero and one unit is the distance to the middle of the picture.
      // So the numbers are small at every scale and no scene has to be swapped for another.
      let walled = false
      for (const s of [...scenes].reverse()) {
        const pixels = (s.size / distance) * height
        s.group.visible = !walled && pixels > 0.4
        s.group.scale.setScalar(s.unit / distance)
        s.group.position.copy(eye).multiplyScalar(-1 / distance)
        for (const f of s.fades) {
          const opacity = opacityAt(f.stops, view.distance)
          f.material.visible = opacity > 0.004
          f.material.opacity = opacity
          const transparent = opacity < 1
          if (f.material.transparent !== transparent) {
            f.material.transparent = transparent
            f.material.needsUpdate = true
          }
        }
        // Inside a closed wall nothing beyond it can be seen.
        if (s.wall && eye.distanceTo(s.wall.centre) < s.wall.radius * 0.995) walled = true
      }
      // Behind a wall that is still solid nothing smaller can be seen.
      let covered = false
      for (const s of scenes) {
        if (covered) s.group.visible = false
        const inside = s.wall !== undefined && eye.distanceTo(s.wall.centre) < s.wall.radius
        if (s.cover && !inside && s.cover.opacity >= 1) covered = true
      }
      renderer.render(world, camera)
      return distance
    },
    dispose() {
      renderer.dispose()
    },
  }
}
