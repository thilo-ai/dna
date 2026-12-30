import type { RefObject } from 'react'
import { PLAY } from './sources.ts'

/** The text, the slider and the numbers of the model that the visitor plays with. src/play.ts brings them to life. */
export function PackCard({ card }: { card: RefObject<HTMLDivElement | null> }) {
  return (
    <section className="play" id="play">
      <div className="hold">
        <div className="card" ref={card}>
          <h2>{PLAY.title}</h2>
          {/* All three texts lie in the same place, so the card never changes its size. */}
          <div className="captions">
            {PLAY.stages.map((stage, i) => (
              <p key={stage.name} data-caption className={i === 0 ? 'shown' : undefined}>
                {stage.text}
              </p>
            ))}
          </div>
          <dl className="numbers">
            <div>
              <dt>Stretched out</dt>
              <dd data-value="straight" />
            </div>
            <div>
              <dt>Its size now</dt>
              <dd data-value="packed" />
            </div>
            <div>
              <dt>Shorter by</dt>
              <dd data-value="shorter" />
            </div>
          </dl>
          <p className="note">{PLAY.note}</p>
          <input type="range" min="0" max="1" step="0.002" defaultValue="0" aria-label="Pack the DNA" />
          <div className="stages">
            {PLAY.stages.map((stage, i) => (
              <button key={stage.name} type="button" data-stage aria-pressed={i === 0}>
                {stage.name}
              </button>
            ))}
          </div>
          <p className="simplified">
            <strong>Simplified:</strong> {PLAY.simplified}
          </p>
        </div>
      </div>
    </section>
  )
}
