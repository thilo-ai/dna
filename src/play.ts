// The visitor's hands: turning the model, pulling the strands apart, and the slider that packs the DNA. Mouse, finger and keyboard.
import { BEADS, lengthsAt } from './pack.ts'
import type { Handles, Posture } from './posture.ts'
import { formatLong } from './ruler.ts'

export interface Play {
  posture: Posture
  /** The model can only be touched while it is in the picture. */
  setActive(active: boolean): void
  /** Moves on by some seconds and answers whether anything still moves. With `still` everything happens at once. */
  step(seconds: number, still: boolean): boolean
  placeHandles(handles?: Handles): void
  dispose(): void
}

const STAGES = [0, BEADS, 1]
const STAGE_NAMES = ['Loose thread', 'Beads on a string', 'Full nucleus']
const LEAN = 0.7

/** `card` has the slider and the numbers, `grips` are the two round handles. `wake` is called when something has to be drawn. */
export function createPlay(view: HTMLElement, card: HTMLElement, grips: HTMLElement[], wake: () => void): Play {
  const slider = card.querySelector<HTMLInputElement>('input')!
  const buttons = [...card.querySelectorAll<HTMLButtonElement>('[data-stage]')]
  const captions = [...card.querySelectorAll<HTMLElement>('[data-caption]')]
  const [straight, packed, shorter] = ['straight', 'packed', 'shorter'].map((name) => card.querySelector<HTMLElement>(`[data-value=${name}]`)!)
  const events = new AbortController()
  const { signal } = events
  const posture: Posture = { pack: 0, open: 0, yaw: 0, pitch: 0 }
  let active = false
  let goal = 0
  /** A finger on the slider is followed quickly; after a tap on a name the model takes its time. */
  let quick = false
  /** Where the model turns by itself, so that its open side looks at the visitor. */
  let face: number | undefined
  let glide = 0
  let written = -1

  const write = () => {
    if (written === posture.pack) return
    written = posture.pack
    const { straight: long, packed: room } = lengthsAt(posture.pack)
    straight.textContent = formatLong(long)
    packed.textContent = `${formatLong(room)} ${posture.pack > BEADS ? 'wide' : 'long'}`
    const times = Math.max(1, long / room)
    shorter.textContent = times < 1.05 ? 'not packed' : `${Number(times.toPrecision(2)).toLocaleString('en')} times`
    const stage = posture.pack < 0.25 ? 0 : posture.pack < 0.75 ? 1 : 2
    captions.forEach((caption, i) => caption.classList.toggle('shown', i === stage))
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(Math.abs(posture.pack - STAGES[i]) < 0.02)))
    slider.setAttribute('aria-valuetext', `${STAGE_NAMES[stage]}: ${straight.textContent} of DNA, ${packed.textContent}`)
  }
  const packTo = (value: number, fast: boolean) => {
    goal = value
    quick = fast
    glide = 0
    // The nucleus is open on one side only: show that one.
    if (value > BEADS) face = Math.round(posture.yaw / (2 * Math.PI)) * 2 * Math.PI
    wake()
  }
  slider.addEventListener('input', () => packTo(Number(slider.value), true), { signal })
  buttons.forEach((button, i) =>
    button.addEventListener(
      'click',
      () => {
        slider.value = String(STAGES[i])
        packTo(STAGES[i], false)
      },
      { signal },
    ),
  )

  // Turning. On touch screens the browser keeps the up and down movement for scrolling (`touch-action` in the styles).
  let held: { id: number; x: number; y: number; time: number } | undefined
  view.addEventListener(
    'pointerdown',
    (e) => {
      if (!active || held || e.button !== 0) return
      held = { id: e.pointerId, x: e.clientX, y: e.clientY, time: e.timeStamp }
      view.setPointerCapture(e.pointerId)
      view.classList.add('held')
      glide = 0
      face = undefined
    },
    { signal },
  )
  view.addEventListener(
    'pointermove',
    (e) => {
      if (held?.id !== e.pointerId) return
      const [dx, dy] = [e.clientX - held.x, e.clientY - held.y]
      posture.yaw += dx * 0.01
      if (e.pointerType !== 'touch') posture.pitch = Math.min(LEAN, Math.max(-LEAN, posture.pitch + dy * 0.006))
      const seconds = Math.max(0.004, (e.timeStamp - held.time) / 1000)
      glide += ((dx * 0.01) / seconds - glide) * 0.4
      held = { id: e.pointerId, x: e.clientX, y: e.clientY, time: e.timeStamp }
      wake()
    },
    { signal },
  )
  const release = (e: PointerEvent) => {
    if (held?.id !== e.pointerId) return
    // Held still before letting go: then it stays as it is.
    if (e.timeStamp - held.time > 80) glide = 0
    glide = Math.min(5, Math.max(-5, glide))
    held = undefined
    view.classList.remove('held')
    wake()
  }
  view.addEventListener('pointerup', release, { signal })
  view.addEventListener('pointercancel', release, { signal })
  view.addEventListener(
    'keydown',
    (e) => {
      const turn = { ArrowLeft: [-0.2, 0], ArrowRight: [0.2, 0], ArrowUp: [0, -0.12], ArrowDown: [0, 0.12] }[e.key]
      if (!active || !turn) return
      e.preventDefault()
      face = undefined
      glide = 0
      posture.yaw += turn[0]
      posture.pitch = Math.min(LEAN, Math.max(-LEAN, posture.pitch + turn[1]))
      wake()
    },
    { signal },
  )

  // Pulling the strands apart. Both handles do the same, each to its own side.
  let at: Handles | undefined
  const openTo = (open: number) => {
    posture.open = Math.min(1, Math.max(0, open))
    grips[1].setAttribute('aria-valuenow', String(Math.round(posture.open * 100)))
    wake()
  }
  const showOpening = () => {
    glide = 0
    face = Math.round(posture.yaw / Math.PI) * Math.PI
  }
  grips.forEach((grip, i) => {
    const side = i ? 1 : -1
    let pulled: { id: number; x: number; y: number; open: number } | undefined
    grip.addEventListener(
      'pointerdown',
      (e) => {
        if (pulled || e.button !== 0) return
        pulled = { id: e.pointerId, x: e.clientX, y: e.clientY, open: posture.open }
        grip.setPointerCapture(e.pointerId)
        showOpening()
        wake()
      },
      { signal },
    )
    grip.addEventListener(
      'pointermove',
      (e) => {
        if (pulled?.id !== e.pointerId || !at) return
        openTo(pulled.open + (side * ((e.clientX - pulled.x) * at.right + (e.clientY - pulled.y) * at.down)) / at.pull)
      },
      { signal },
    )
    for (const end of ['pointerup', 'pointercancel'] as const)
      grip.addEventListener(end, (e) => void (pulled?.id === e.pointerId && (pulled = undefined)), { signal })
  })
  grips[1].addEventListener(
    'keydown',
    (e) => {
      const to = { ArrowRight: posture.open + 0.1, ArrowUp: posture.open + 0.1, ArrowLeft: posture.open - 0.1, ArrowDown: posture.open - 0.1, Home: 0, End: 1 }[e.key]
      if (to === undefined) return
      e.preventDefault()
      showOpening()
      openTo(to)
    },
    { signal },
  )

  write()
  return {
    posture,
    setActive(now) {
      if (active === now) return
      active = now
      view.classList.toggle('playing', now)
      view.tabIndex = now ? 0 : -1
      if (!now) glide = 0
    },
    step(seconds, still) {
      const left = goal - posture.pack
      const most = Math.min(quick ? 6 : 0.32, Math.abs(left) * (quick ? 14 : 5) + 0.01) * seconds
      posture.pack = still || Math.abs(left) <= most ? goal : posture.pack + Math.sign(left) * most
      if (posture.pack > 0.06 && posture.open > 0) {
        posture.open = 0
        grips[1].setAttribute('aria-valuenow', '0')
      }
      if (face !== undefined) {
        const k = still ? 1 : 1 - Math.exp(-seconds * 7)
        posture.yaw += (face - posture.yaw) * k
        posture.pitch -= posture.pitch * k
        if (Math.abs(face - posture.yaw) + Math.abs(posture.pitch) < 0.001) {
          posture.yaw = face
          posture.pitch = 0
          face = undefined
        }
      } else if (!held) {
        if (still) glide = 0
        posture.yaw += glide * seconds
        glide *= Math.exp(-seconds * 2.6)
        if (Math.abs(glide) < 0.02) glide = 0
      }
      write()
      return posture.pack !== goal || face !== undefined || (!held && glide !== 0)
    },
    placeHandles(handles) {
      at = handles
      grips.forEach((grip, i) => {
        grip.hidden = !handles
        if (!handles) return
        const away = (i ? 1 : -1) * handles.away
        grip.style.transform = `translate(${(handles.x + away * handles.right).toFixed(1)}px, ${(handles.y + away * handles.down).toFixed(1)}px)`
      })
    },
    dispose: () => events.abort(),
  }
}
