import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Vector3 } from 'three'
import { createJourney, type Journey } from './journey.ts'
import type { Room } from './frame.ts'
import { Microscope } from './Microscope.tsx'
import { PackCard } from './PackCard.tsx'
import { KEYS, RESTS_FROM } from './path.ts'
import { createPlay } from './play.ts'
import { metresPerPixel } from './ruler.ts'
import { Ruler, type DrawRuler } from './Ruler.tsx'
import { ALSO_SIMPLIFIED, PLAY, SOURCES, STOPS } from './sources.ts'

const LAST = KEYS.length - 1
/** After the last stop comes the model that the visitor plays with. */
const MODEL = LAST + 1

const calm = matchMedia('(prefers-reduced-motion: reduce)')
const onCalm = (changed: () => void) => {
  calm.addEventListener('change', changed)
  return () => calm.removeEventListener('change', changed)
}
const unit = (x: number) => Math.min(1, Math.max(0, x))
/** From the last stop to the model: the picture goes dark and comes back, 0 to 1. */
const change = (t: number) => unit((t - LAST - 0.36) / 0.34)

export function App() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const stops = useRef<HTMLDivElement>(null)
  const drawRuler = useRef<DrawRuler | null>(null)
  const card = useRef<HTMLDivElement>(null)
  const grips = useRef<HTMLDivElement>(null)
  const [broken, setBroken] = useState(false)
  const isCalm = useSyncExternalStore(onCalm, () => calm.matches)

  // The page is built after loading, so the browser cannot find the target of a link like /#sources by itself.
  useEffect(() => {
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView()
  }, [])

  useEffect(() => {
    const el = canvas.current!
    let journey: Journey
    try {
      journey = createJourney(el, () => {
        draw()
        drawStills()
      })
    } catch {
      setBroken(true)
      return
    }
    const sections = [...stops.current!.querySelectorAll('section')]
    const cards = sections.slice(0, MODEL).map((s) => s.querySelector<HTMLElement>('.card')!)
    const packCard = card.current!
    const hold = packCard.parentElement!
    const title = stops.current!.querySelector('h1')!
    const play = createPlay(el, packCard, [...grips.current!.children] as HTMLElement[], () => wake())
    let places: { top: number; height: number }[] = []
    /** Where the texts stay while they are read: the `top` of their style, in pixels. */
    let rest = 0
    // The camera is at its stop when the middle of the text's section passes the middle of the screen.
    const wanted = () => {
      const middle = scrollY + innerHeight / 2
      const i = Math.max(0, places.findLastIndex((p) => p.top <= middle))
      const t = Math.min(MODEL, Math.max(0, i + (middle - places[i].top) / places[i].height - 0.5))
      return calm.matches ? Math.round(t) : t
    }
    const isTall = () => el.clientWidth / el.clientHeight < 0.9
    /** The part of the screen that a text leaves free: beside it on wide screens, between it and the ruler on tall ones. */
    const roomFor = (card: HTMLElement, below = 0): Room => {
      const [width, height] = [el.clientWidth, el.clientHeight]
      const ruler = document.querySelector('.ruler')?.getBoundingClientRect()
      const stage = el.getBoundingClientRect().top
      const gap = Math.min(28, width * 0.04)
      if (isTall()) {
        const top = Math.max(ruler ? ruler.bottom - stage : 0, below) + gap
        return { left: gap, right: width - gap, top, bottom: Math.max(top + 120, rest - card.offsetHeight - gap) }
      }
      return { left: card.getBoundingClientRect().right + gap, right: width - gap, top: gap, bottom: (ruler ? ruler.top - stage : height) - gap / 2 }
    }
    const measure = () => {
      places = sections.map((s) => ({ top: s.offsetTop, height: s.offsetHeight }))
      rest = parseFloat(getComputedStyle(cards[LAST]).top)
      // On tall screens the title of the page is above the man.
      const rooms = cards.map((card, i) => roomFor(card, i === 0 ? title.offsetTop + title.offsetHeight : 0))
      journey.resize(el.clientWidth, el.clientHeight, rooms, roomFor(packCard))
    }
    // Where the camera waits, the texts fade while they come and go, so they do not slide across the picture.
    const fadeCards = () => {
      // On tall screens every text would pass over the picture, so there all of them fade, and sooner.
      const tall = isTall()
      const fade = innerHeight * (tall ? 0.09 : 0.2)
      const seen = (moved: number) => unit(1 - Math.max(0, Math.abs(moved) - 2) / fade)
      const before = cards.map((card, i) => (tall || i >= RESTS_FROM ? seen(sections[i].getBoundingClientRect().top + card.offsetTop - rest) : 1))
      // The card of the model leaves together with the model, so it only fades when it comes.
      const last = seen(Math.max(0, hold.getBoundingClientRect().top))
      before.forEach((opacity, i) => {
        cards[i].style.opacity = String(opacity)
        cards[i].style.visibility = opacity ? '' : 'hidden'
      })
      packCard.style.opacity = String(last)
    }
    measure()
    let t = wanted()
    /** How bright the picture is. It goes dark for a moment between two pictures that no flight connects. */
    let bright = 1
    let frame = 0
    let before = 0
    // Times between pictures while the camera moves, to notice a device that cannot keep up.
    let slow = 0
    let count = 0
    const draw = () => {
      const playing = change(t) >= 0.5
      play.setActive(change(t) > 0.8)
      let distance: number
      if (playing) {
        const drawn = journey.drawModel(play.posture)
        distance = drawn.distance
        play.placeHandles(change(t) > 0.8 ? drawn.handles : undefined)
      } else {
        distance = journey.draw(t)
        play.placeHandles()
      }
      const dark = calm.matches ? bright : Math.abs(2 * change(t) - 1)
      el.style.opacity = dark === 1 ? '' : dark.toFixed(3)
      drawRuler.current?.(metresPerPixel(distance, el.clientHeight))
      el.dataset.t = t.toFixed(3)
      el.dataset.metresPerPixel = String(metresPerPixel(distance, el.clientHeight))
    }
    const tick = (now: number) => {
      // The time of a frame can lie just before the moment it was asked for.
      const seconds = Math.min(0.1, Math.max(0, (now - before) / 1000))
      before = now
      if (seconds > 0.004) {
        count++
        if (seconds > 0.024) slow++
        if (count === 24) {
          if (slow > 12) journey.faster()
          slow = count = 0
        }
      }
      const goal = wanted()
      if (calm.matches) {
        // No flight: the picture fades out, and the next one fades in.
        if (t !== goal) {
          bright = Math.max(0, bright - seconds / 0.22)
          if (bright === 0) t = goal
        } else bright = Math.min(1, bright + seconds / 0.35)
      } else {
        bright = 1
        t += (goal - t) * (1 - Math.exp(-seconds * 5))
        if (Math.abs(goal - t) < 0.0004) t = goal
      }
      const moving = play.step(seconds, calm.matches)
      draw()
      frame = t === goal && bright === 1 && !moving ? 0 : requestAnimationFrame(tick)
    }
    const wake = () => {
      fadeCards()
      if (frame) return
      before = performance.now()
      frame = requestAnimationFrame(tick)
    }
    // The stills of our model under "Under the microscope". They are drawn when the visitor comes near them, one at a time,
    // so that scrolling never waits for all of them. Until every scene is built, the next try comes with the next scene.
    const stills = [...document.querySelectorAll<HTMLCanvasElement>('canvas[data-still]')]
    let near = false
    let stillTimer = 0
    const drawStills = () => {
      if (!near || !stills.length || stillTimer) return
      stillTimer = window.setTimeout(() => {
        stillTimer = 0
        const { t, field, right, up, from } = stills[0].dataset
        const side = from ? new Vector3(...from.split(' ').map(Number)) : undefined
        if (!journey.still(stills[0], Number(t), Number(field), [Number(right), Number(up)], side)) return
        stills.shift()
        draw()
        drawStills()
      }, 70)
    }
    const nearStills = new IntersectionObserver(
      (seen) => {
        if (!seen.some((s) => s.isIntersecting)) return
        near = true
        nearStills.disconnect()
        drawStills()
      },
      { rootMargin: '150% 0px' },
    )
    const microscope = document.getElementById('microscope')
    if (microscope) nearStills.observe(microscope)
    const observer = new ResizeObserver(() => {
      measure()
      draw()
      wake()
    })
    observer.observe(el)
    addEventListener('scroll', wake, { passive: true })
    // The heights of the page are different without the flight.
    const settle = () => {
      measure()
      wake()
    }
    calm.addEventListener('change', settle)
    void document.fonts.ready.then(() => {
      measure()
      draw()
    })
    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(stillTimer)
      nearStills.disconnect()
      observer.disconnect()
      removeEventListener('scroll', wake)
      calm.removeEventListener('change', settle)
      play.dispose()
      journey.dispose()
    }
  }, [])

  return (
    <>
      <main>
        <div ref={stops} className="journey">
          <div className="track">
            <div className="stage">
              <canvas ref={canvas} className="view" role="img" aria-label="The picture for the text on the page. At the end it is a model of the DNA, and the arrow keys turn it." />
              <div ref={grips}>
                <button type="button" className="grip" hidden tabIndex={-1} aria-hidden="true" />
                <button type="button" className="grip" hidden role="slider" aria-label="Pull the two strands apart" aria-valuemin={0} aria-valuemax={100} aria-valuenow={0} />
              </div>
              {broken ? (
                <p className="broken">The 3D view needs WebGL, which this browser does not offer. The texts and the sources still work.</p>
              ) : (
                <Ruler drawRef={drawRuler} />
              )}
            </div>
          </div>
          <h1>From the human body to the atoms of DNA</h1>
          {STOPS.map((stop, i) => (
            <section key={stop.title} className={i >= RESTS_FROM ? 'rest' : undefined}>
              <div className="card">
                <h2>{stop.title}</h2>
                <p className="size">{stop.size}</p>
                <p>{(isCalm && stop.calm) || stop.text}</p>
                <p className="simplified">
                  <strong>Simplified:</strong> {stop.simplified}
                </p>
              </div>
            </section>
          ))}
          <PackCard card={card} />
        </div>
        <Microscope withModel={!broken} />
        <section id="sources">
          <h2>Sizes and sources</h2>
          <dl>
            {SOURCES.map((s) => (
              <div key={s.what}>
                <dt>{s.what}</dt>
                <dd>
                  <span className="size">{s.size}</span>
                  <a href={s.link}>{s.title}</a>
                  {s.note && <span>{s.note}</span>}
                </dd>
              </div>
            ))}
          </dl>
          <h2>What is simplified</h2>
          <ul>
            {ALSO_SIMPLIFIED.map((line) => (
              <li key={line}>{line}</li>
            ))}
            {STOPS.map((s) => (
              <li key={s.title}>
                <strong>{s.title}:</strong> {s.simplified}
              </li>
            ))}
            <li>
              <strong>The model at the end:</strong> {PLAY.simplified}
            </li>
          </ul>
        </section>
      </main>
      <footer>
        <p>
          Measured structures from the <a href="https://www.rcsb.org">Protein Data Bank</a>: nucleosome{' '}
          <a href="https://doi.org/10.2210/pdb1AOI/pdb">1AOI</a> by Luger, Mäder, Richmond, Sargent and Richmond (1997); double helix{' '}
          <a href="https://doi.org/10.2210/pdb1BNA/pdb">1BNA</a> by Drew, Wing, Takano, Broka, Tanaka, Itakura and Dickerson (1981).
        </p>
        <p>
          Idea and direction: Igor Jeremić (<a href="https://github.com/ijdigital">@ijdigital</a> on GitHub). Built with{' '}
          <a href="https://thilo-ai.com">Thilo-AI</a>.
        </p>
        <p>
          The code of this site is open source (MIT license): <a href="https://github.com/thilo-ai/dna">github.com/thilo-ai/dna</a>
        </p>
        <p>
          The way of drawing is inspired by <a href="https://github.com/Aaryan1524/Visualize">Visualize</a> by{' '}
          <a href="https://github.com/Aaryan1524">Aaryan1524</a> (MIT license).
        </p>
      </footer>
    </>
  )
}
