import { Matrix4, PerspectiveCamera, Scene as World, Vector3, WebGLRenderer } from 'three'
import { FOV } from './ruler.ts'
import { frameAt, framesFor, type Frame, type Room } from './frame.ts'
import { viewAt } from './path.ts'
import { backdrop, lights, setFrame, setLight } from './look.ts'
import { opacityAt, PHONE, type Scene } from './scenes/kit.ts'
import { body } from './scenes/body.ts'
import { bone } from './scenes/bone.ts'
import { marrow } from './scenes/marrow.ts'
import { cell } from './scenes/cell.ts'
import { nucleus } from './scenes/nucleus.ts'
import { chromatin } from './scenes/chromatin.ts'
import { pair } from './scenes/pair.ts'

export interface Journey {
  /** `rooms`: the parts of the screen that the text leaves free, for the stops where the camera waits. */
  resize(width: number, height: number, rooms: Room[]): void
  /** Draws the picture at t and answers how far the middle of the picture is, in metres. */
  draw(t: number): number
  /** Draws with fewer pixels from now on, because the pictures come too slowly. */
  faster(): void
  dispose(): void
}

/** From large to small. Every scene is built around the same point: the A–T pair at the end. */
const SCENES = [body, bone, marrow, cell, nucleus, chromatin, pair]

/** How many real pixels per CSS pixel. When the pictures come too slowly, the next one is used. */
const SHARPNESS = PHONE ? [1.75, 1.4, 1.1, 0.9] : [2, 1.5, 1.2, 1]

/** The scenes are built one after the other, in slices of a few milliseconds, so scrolling never waits. `changed` is called after each. */
export function createJourney(canvas: HTMLCanvasElement, changed: () => void): Journey {
  const renderer = new WebGLRenderer({ canvas, antialias: true })
  renderer.setClearColor('#07080d')
  const world = new World()
  const camera = new PerspectiveCamera(FOV, 1, 0.02, 6000)
  const rig = lights()
  world.add(backdrop(), rig)
  const scenes: Scene[] = []
  let stopped = false
  let drawnAt = 0
  let timer = 0
  const build = async () => {
    for (const make of SCENES) {
      const making = make()
      let scene: Scene | undefined
      while (!scene) {
        // The man comes first and quickly; the rest fits between two pictures.
        const until = performance.now() + (scenes.length && performance.now() - drawnAt < 250 ? 6 : 30)
        while (!scene && performance.now() < until) {
          const { done, value } = making.next()
          if (done) scene = value
        }
        await new Promise<void>((next) => (timer = window.setTimeout(next, 0)))
        if (stopped) return
      }
      world.add(scene.group)
      // Prepare the shaders before the scene is needed. Until then it stays hidden.
      const together = renderer.extensions.has('KHR_parallel_shader_compile')
      const ready = together ? renderer.compileAsync(scene.group, camera, world).catch(() => undefined) : renderer.compile(scene.group, camera, world)
      scene.group.visible = false
      await ready
      if (stopped) return
      // Draw it once into a single pixel. This sends it to the graphics chip now, not in the middle of a scroll.
      for (const s of scenes) s.group.visible = false
      scene.group.visible = true
      renderer.setViewport(0, 0, 1, 1)
      renderer.render(world, camera)
      renderer.setViewport(0, 0, cssWidth, cssHeight)
      scenes.push(scene)
      canvas.dataset.scenes = String(scenes.length)
      changed()
    }
  }
  void build()

  let sharp = 0
  let [cssWidth, cssHeight] = [1, 1]
  const fit = () => {
    renderer.setPixelRatio(Math.min(devicePixelRatio, SHARPNESS[sharp]))
    renderer.setSize(cssWidth, cssHeight, false)
  }
  let height = 1
  let frames: Frame[] = []
  const turn = new Matrix4()
  const origin = new Vector3()

  return {
    resize(width, h, rooms) {
      height = h
      ;[cssWidth, cssHeight] = [width, h]
      camera.aspect = width / h
      frames = framesFor(width, h, rooms)
      fit()
    },
    faster() {
      if (scenes.length < SCENES.length || sharp === SHARPNESS.length - 1) return
      sharp++
      fit()
    },
    draw(t) {
      drawnAt = performance.now()
      const view = viewAt(t)
      const frame = frameAt(frames, t)
      const distance = view.distance * frame.further
      // This moves the picture without scaling it.
      camera.setViewOffset(cssWidth, height, -frame.x, -frame.y, cssWidth, height)
      const ratio = renderer.getPixelRatio()
      setFrame((cssWidth / 2 + frame.x) * ratio, (height / 2 - frame.y) * ratio, height * ratio, ratio)
      const eye = view.look.clone().add(frame.shift).addScaledVector(view.from, distance)
      turn.lookAt(view.from, origin, view.up)
      camera.quaternion.setFromRotationMatrix(turn)
      rig.quaternion.copy(camera.quaternion)
      setLight(t)

      // The camera stays at zero and one unit is the distance to the middle of the picture.
      // So the numbers are small at every scale and no scene has to be swapped for another.
      let walled = false
      for (const s of [...scenes].reverse()) {
        const pixels = (s.size / distance) * height
        s.group.visible = !walled && pixels > 1.5
        s.group.scale.setScalar(s.unit / distance)
        s.group.position.copy(eye).multiplyScalar(-1 / distance)
        for (const f of s.fades) {
          const opacity = opacityAt(f.stops, view.distance)
          f.material.visible = opacity > 0.004
          f.material.opacity = opacity
          // While something fades, blending already smooths its edges.
          if (f.material.userData.cleanCut) f.material.alphaToCoverage = opacity >= 1
          f.material.transparent = opacity < 1 || f.material.userData.seeThrough === true
        }
        // Inside a closed wall nothing beyond it can be seen.
        if (s.wall && eye.distanceTo(s.wall.centre) < s.wall.radius * 0.995) walled = true
      }
      renderer.render(world, camera)
      return distance
    },
    dispose() {
      stopped = true
      clearTimeout(timer)
      renderer.dispose()
    },
  }
}
