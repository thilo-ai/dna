import { useEffect, useRef, useState } from 'react'
import { createJourney, type Journey } from './journey.ts'
import type { Room } from './frame.ts'
import { KEYS, RESTS_FROM } from './path.ts'
import { metresPerPixel } from './ruler.ts'
import { Ruler, type DrawRuler } from './Ruler.tsx'
import { ALSO_SIMPLIFIED, SOURCES, STOPS } from './sources.ts'

const LAST = KEYS.length - 1

export function App() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const stops = useRef<HTMLDivElement>(null)
  const drawRuler = useRef<DrawRuler | null>(null)
  const [broken, setBroken] = useState(false)

  // The page is built after loading, so the browser cannot find the target of a link like /#sources by itself.
  useEffect(() => {
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView()
  }, [])

  useEffect(() => {
    const el = canvas.current!
    let journey: Journey
    try {
      journey = createJourney(el, () => draw())
    } catch {
      setBroken(true)
      return
    }
    const still = matchMedia('(prefers-reduced-motion: reduce)')
    const sections = [...stops.current!.querySelectorAll('section')]
    const cards = sections.map((s) => s.querySelector<HTMLElement>('.card')!)
    let places: { top: number; height: number }[] = []
    /** Where the texts stay while they are read: the `top` of their style, in pixels. */
    let rest = 0
    // The camera is at its stop when the middle of the text's section passes the middle of the screen.
    const wanted = () => {
      const middle = scrollY + innerHeight / 2
      const i = Math.max(0, places.findLastIndex((p) => p.top <= middle))
      return Math.min(LAST, Math.max(0, i + (middle - places[i].top) / places[i].height - 0.5))
    }
    /** The part of the screen that a text leaves free: beside it on wide screens, between it and the ruler on tall ones. */
    const roomFor = (card: HTMLElement): Room => {
      const [width, height] = [el.clientWidth, el.clientHeight]
      const ruler = document.querySelector('.ruler')?.getBoundingClientRect()
      const stage = el.getBoundingClientRect().top
      const gap = Math.min(28, width * 0.04)
      if (width / height < 0.9) {
        const top = (ruler ? ruler.bottom - stage : 0) + gap
        return { left: gap, right: width - gap, top, bottom: Math.max(top + 120, rest - card.offsetHeight - gap) }
      }
      return { left: card.getBoundingClientRect().right + gap, right: width - gap, top: gap, bottom: (ruler ? ruler.top - stage : height) - gap / 2 }
    }
    const measure = () => {
      places = sections.map((s) => ({ top: s.offsetTop, height: s.offsetHeight }))
      rest = parseFloat(getComputedStyle(cards[LAST]).top)
      journey.resize(el.clientWidth, el.clientHeight, cards.slice(RESTS_FROM).map(roomFor))
    }
    // The texts of these stops fade while they come and go, so they do not slide across the picture.
    const fadeCards = () => {
      // On tall screens they pass over the picture, so there they are gone sooner.
      const fade = innerHeight * (innerWidth / innerHeight < 0.9 ? 0.09 : 0.2)
      const before = cards.slice(RESTS_FROM).map((card, i) => sections[RESTS_FROM + i].getBoundingClientRect().top + card.offsetTop - rest)
      before.forEach((moved, i) => (cards[RESTS_FROM + i].style.opacity = String(Math.max(0, 1 - Math.max(0, Math.abs(moved) - 2) / fade))))
    }
    measure()
    let t = wanted()
    let frame = 0
    let before = 0
    // Times between pictures while the camera moves, to notice a device that cannot keep up.
    let slow = 0
    let count = 0
    const draw = () => {
      const distance = journey.draw(t)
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
      t += still.matches ? goal - t : (goal - t) * (1 - Math.exp(-seconds * 5))
      if (Math.abs(goal - t) < 0.0004) t = goal
      draw()
      frame = t === goal ? 0 : requestAnimationFrame(tick)
    }
    const wake = () => {
      fadeCards()
      if (frame) return
      before = performance.now()
      frame = requestAnimationFrame(tick)
    }
    const observer = new ResizeObserver(() => {
      measure()
      draw()
      wake()
    })
    observer.observe(el)
    addEventListener('scroll', wake, { passive: true })
    void document.fonts.ready.then(() => {
      measure()
      draw()
    })
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      removeEventListener('scroll', wake)
      journey.dispose()
    }
  }, [])

  return (
    <>
      <main>
        <div ref={stops} className="journey">
          <div className="track">
            <div className="stage">
              <canvas ref={canvas} className="view" aria-hidden="true" />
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
                <p>{stop.text}</p>
                <p className="simplified">
                  <strong>Simplified:</strong> {stop.simplified}
                </p>
              </div>
            </section>
          ))}
        </div>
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
          The way of drawing is inspired by <a href="https://github.com/Aaryan1524/Visualize">Visualize</a> by{' '}
          <a href="https://github.com/Aaryan1524">Aaryan1524</a> (MIT license).
        </p>
      </footer>
    </>
  )
}
