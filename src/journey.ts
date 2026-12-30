import { Matrix4, PerspectiveCamera, Quaternion, Scene as World, Vector3, WebGLRenderer } from 'three'
import { FOV } from './ruler.ts'
import { frameAt, framesFor, type Frame, type Room } from './frame.ts'
import { NUCLEUS_CENTRE, viewAt } from './path.ts'
import { BEADS, smooth, unit } from './pack.ts'
import { modelDistances, tiltFor, type Handles, type Posture } from './posture.ts'
import { NM } from './sizes.ts'
import { backdrop, lights, setFrame, setLight } from './look.ts'
import { opacityAt, PHONE, type Scene } from './scenes/kit.ts'
import { body } from './scenes/body.ts'
import { bone } from './scenes/bone.ts'
import { marrow } from './scenes/marrow.ts'
import { cell } from './scenes/cell.ts'
import { nucleus } from './scenes/nucleus.ts'
import { chromatin } from './scenes/chromatin.ts'
import { pair } from './scenes/pair.ts'
import { model, PULL, type Model } from './scenes/model.ts'

export interface Journey {
  /** `rooms`: the parts of the screen that the texts leave free, one per stop, and the one for the model after the journey. */
  resize(width: number, height: number, rooms: Room[], modelRoom: Room): void
  /** Draws the picture at t and answers how far the middle of the picture is, in metres. */
  draw(t: number): number
  /** Draws the model that the visitor plays with. `handles` are the places on the screen where the strands can be held. */
  drawModel(posture: Posture): { distance: number; handles?: Handles }
  /**
   * Draws the picture of the journey at t once more into a square canvas of its own, `field` metres wide, to stand beside a
   * photo of the same width. `shift` moves the middle of the picture, in widths of it, and `from` is another side to look from
   * than on the journey. The picture on the screen has to be drawn again afterwards. Answers false as long as the scenes are
   * still being built.
   */
  still(into: HTMLCanvasElement, t: number, field: number, shift?: [number, number], from?: Vector3): boolean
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
  let toy: Model | undefined
  let stopped = false
  let drawnAt = 0
  let timer = 0
  const build = async () => {
    for (const make of [...SCENES, model]) {
      const making = make()
      let scene: Scene | Model | undefined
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
      if ('show' in scene) scene.show(BEADS, 0)
      scene.group.visible = true
      renderer.setViewport(0, 0, 1, 1)
      renderer.render(world, camera)
      renderer.setViewport(0, 0, cssWidth, cssHeight)
      if ('show' in scene) {
        // Once more with the loose helix, which was hidden in the thread.
        scene.show(0.05, 0)
        renderer.setViewport(0, 0, 1, 1)
        renderer.render(world, camera)
        renderer.setViewport(0, 0, cssWidth, cssHeight)
        toy = scene
      } else scenes.push(scene)
      canvas.dataset.scenes = String(scenes.length + (toy ? 1 : 0))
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
  let modelRoom: Room = { left: 0, top: 0, right: 1, bottom: 1 }
  let distanceOf = (_: number) => 1
  let tilt = 0

  /** Makes a thing as see-through as it has to be at this distance. */
  const fade = ({ material, stops }: Scene['fades'][number], distance: number, factor = 1) => {
    const opacity = opacityAt(stops, distance) * factor
    material.visible = opacity > 0.004
    material.opacity = opacity
    // While something fades, blending already smooths its edges.
    if (material.userData.cleanCut) material.alphaToCoverage = opacity >= 1
    material.transparent = opacity < 1 || material.userData.seeThrough === true
  }
  /** Puts the middle of the picture to a place of the screen, given in pixels from its middle. This moves the picture without scaling it. */
  const aim = (x: number, y: number) => {
    camera.setViewOffset(cssWidth, height, -x, -y, cssWidth, height)
    const ratio = renderer.getPixelRatio()
    setFrame((cssWidth / 2 + x) * ratio, (height / 2 - y) * ratio, height * ratio, ratio)
  }

  /** Puts every scene where the camera sees it from `eye`, and makes it as see-through as it is on the journey at the distance `faded`. */
  const place = (eye: Vector3, distance: number, faded: number, pixelsHigh: number) => {
    // The camera stays at zero and one unit is the distance to the middle of the picture.
    // So the numbers are small at every scale and no scene has to be swapped for another.
    if (toy) toy.group.visible = false
    let walled = false
    for (const s of [...scenes].reverse()) {
      const pixels = (s.size / distance) * pixelsHigh
      s.group.visible = !walled && pixels > 1.5
      s.group.quaternion.identity()
      s.group.scale.setScalar(s.unit / distance)
      s.group.position.copy(eye).multiplyScalar(-1 / distance)
      for (const f of s.fades) fade(f, faded)
      // Inside a closed wall nothing beyond it can be seen.
      if (s.wall && eye.distanceTo(s.wall.centre) < s.wall.radius * 0.995) walled = true
    }
  }

  return {
    resize(width, h, rooms, forModel) {
      height = h
      ;[cssWidth, cssHeight] = [width, h]
      camera.aspect = width / h
      frames = framesFor(width, h, rooms)
      modelRoom = forModel
      tilt = tiltFor(width, h)
      distanceOf = modelDistances(h, forModel, tilt)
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
      aim(frame.x, frame.y)
      const eye = view.look.clone().add(frame.shift).addScaledVector(view.from, distance)
      turn.lookAt(view.from, origin, view.up)
      camera.quaternion.setFromRotationMatrix(turn)
      rig.quaternion.copy(camera.quaternion)
      setLight(t)

      place(eye, distance, view.distance, height)
      renderer.render(world, camera)
      return distance
    },
    still(into, t, field, shift = [0, 0], from) {
      if (scenes.length < SCENES.length) return false
      // It is drawn into a corner of the same canvas and copied from there at once: no second set of shaders is needed.
      const ratio = renderer.getPixelRatio()
      const side = Math.min(cssWidth, cssHeight, Math.ceil(into.width / ratio))
      const view = viewAt(t)
      const distance = field / (2 * Math.tan((FOV * Math.PI) / 360))
      const towards = from ?? view.from
      turn.lookAt(towards, origin, view.up)
      camera.quaternion.setFromRotationMatrix(turn)
      camera.aspect = 1
      camera.clearViewOffset()
      rig.quaternion.copy(camera.quaternion)
      setLight(t)
      setFrame((side / 2) * ratio, (side / 2) * ratio, side * ratio, ratio)
      const eye = view.look
        .clone()
        .addScaledVector(new Vector3(1, 0, 0).applyQuaternion(camera.quaternion), shift[0] * field)
        .addScaledVector(new Vector3(0, 1, 0).applyQuaternion(camera.quaternion), shift[1] * field)
        .addScaledVector(towards, distance)
      place(eye, distance, view.distance, side)
      renderer.setViewport(0, 0, side, side)
      renderer.setScissor(0, 0, side, side)
      renderer.setScissorTest(true)
      renderer.render(world, camera)
      renderer.setScissorTest(false)
      renderer.setViewport(0, 0, cssWidth, cssHeight)
      camera.aspect = cssWidth / cssHeight
      const pixels = Math.round(side * ratio)
      into.getContext('2d')?.drawImage(canvas, 0, canvas.height - pixels, pixels, pixels, 0, 0, into.width, into.height)
      return true
    },
    drawModel({ pack, open, yaw, pitch }) {
      drawnAt = performance.now()
      const distance = distanceOf(pack)
      const [x, y] = [(modelRoom.left + modelRoom.right - cssWidth) / 2, (modelRoom.top + modelRoom.bottom - height) / 2]
      aim(x, y)
      camera.quaternion.identity()
      camera.updateMatrixWorld()
      rig.quaternion.identity()
      // The same light as in the journey, from the double helix back to the nucleus.
      setLight(8 - 3 * pack)
      for (const s of scenes) s.group.visible = false
      if (!toy) {
        renderer.render(world, camera)
        return { distance }
      }
      toy.show(pack, open)
      // First the slope of the picture, then the way the visitor has turned it.
      const turned = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), pitch)
      turned.multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), -tilt)).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), yaw))
      // The chain lies along x in the nucleus and along y here.
      const lying = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), Math.PI / 2)
      // On the way to the nucleus the middle of the picture moves from the beads to the middle of the nucleus.
      const [near, far] = [distanceOf(BEADS), distanceOf(1)]
      const look = NUCLEUS_CENTRE.clone().applyQuaternion(lying).multiplyScalar(unit((distance - near) / (far - near)))
      const place = look.applyQuaternion(turned).multiplyScalar(-1 / distance)
      place.z -= 1
      toy.group.visible = true
      toy.group.quaternion.copy(turned)
      toy.group.scale.setScalar(NM / distance)
      toy.group.position.copy(place)
      const around = scenes.find((s) => s.name === 'nucleus')
      if (around && pack > BEADS) {
        around.group.visible = true
        around.group.quaternion.copy(turned).multiply(lying)
        around.group.scale.setScalar(around.unit / distance)
        around.group.position.copy(place)
        // It comes up only when the beads have become small, so nothing stands in front of them.
        for (const f of around.fades) fade(f, distance, smooth(unit((pack - BEADS - 0.03) / 0.2)))
      }
      renderer.render(world, camera)
      if (pack > 0.03) return { distance }
      toy.group.updateMatrixWorld()
      const onScreen = (p: Vector3) => {
        const v = p.clone().applyMatrix4(toy!.group.matrixWorld).project(camera)
        return { x: ((v.x + 1) / 2) * cssWidth, y: ((1 - v.y) / 2) * height }
      }
      const [a, b] = toy.tips.map(onScreen)
      const top = onScreen(new Vector3(0, (toy.tips[0].y + toy.tips[1].y) / 2, 0))
      const [right, down] = [Math.cos(tilt), Math.sin(tilt)]
      const across = (p: { x: number; y: number }) => Math.abs((p.x - top.x) * right + (p.y - top.y) * down)
      const perMetre = height / (2 * distance * Math.tan((FOV * Math.PI) / 360))
      return { distance, handles: { ...top, right, down, away: Math.max(across(a), across(b)) + 32, pull: PULL * NM * perMetre } }
    },
    dispose() {
      stopped = true
      clearTimeout(timer)
      renderer.dispose()
    },
  }
}
