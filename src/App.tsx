import { useEffect, useRef, useState } from 'react'
import { createJourney, type Journey } from './journey.ts'
import { KEYS } from './path.ts'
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
    // Each text has the same height; the camera is at its stop when the middle of the text's section passes.
    const wanted = () => {
      const one = stops.current!.offsetHeight / STOPS.length
      return Math.min(LAST, Math.max(0, (scrollY + innerHeight / 2) / one - 0.5))
    }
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
      if (frame) return
      before = performance.now()
      frame = requestAnimationFrame(tick)
    }
    const observer = new ResizeObserver(() => {
      journey.resize(el.clientWidth, el.clientHeight)
      draw()
      wake()
    })
    observer.observe(el)
    addEventListener('scroll', wake, { passive: true })
    void document.fonts.ready.then(draw)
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
          {STOPS.map((stop) => (
            <section key={stop.title}>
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
