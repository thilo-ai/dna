import { COMPARED } from './microscope.ts'
import { STOPS } from './sources.ts'

/** How many pixels the stills of our model have on each side. */
const STILL = 640

/**
 * Real pictures beside ours. The canvases are filled by src/App.tsx, which asks the journey for a still of each stop at the
 * width of the photo. `withModel` is false where the browser cannot draw the 3D view.
 */
export function Microscope({ withModel }: { withModel: boolean }) {
  return (
    <section id="microscope">
      <h2>Under the microscope</h2>
      <p className="lead">
        A real picture next to ours for every stop that has one, both at the same scale. Where no photo is possible, we say how the shape was
        measured. Every photo is in the public domain or under CC BY. Below each photo we say what we changed: we cut out a part and, where it was large, made it smaller.
      </p>
      {COMPARED.map(({ stop, text, photo, field, bar, shift, from }) => (
        <article key={stop}>
          <h3>{STOPS[stop].title}</h3>
          {photo && (
            <div className="pair">
              <figure>
                <div className="tile">
                  <img src={photo.src} alt={photo.alt} loading="lazy" decoding="async" style={{ width: `${((photo.width ?? field) / field) * 100}%` }} />
                  <span className="bar" style={{ width: `${(bar[0] / field) * 100}%` }}>
                    {bar[1]}
                  </span>
                </div>
                <figcaption>Real</figcaption>
              </figure>
              {withModel && (
                <figure>
                  <div className="tile">
                    <canvas
                      data-still
                      data-t={stop}
                      data-field={field}
                      data-right={shift?.[0] ?? 0}
                      data-up={shift?.[1] ?? 0}
                      data-from={from?.join(' ')}
                      width={STILL}
                      height={STILL}
                      role="img"
                      aria-label={`Our picture of this stop, ${STOPS[stop].title}, at the same scale`}
                    />
                    <span className="bar" style={{ width: `${(bar[0] / field) * 100}%` }}>
                      {bar[1]}
                    </span>
                  </div>
                  <figcaption>Ours</figcaption>
                </figure>
              )}
            </div>
          )}
          <p>{text}</p>
          {photo && (
            <p className="credit">
              Photo: {photo.author}. <a href={photo.link}>{photo.source}</a>.{' '}
              {photo.licenceLink ? <a href={photo.licenceLink}>{photo.licence}</a> : photo.licence}. {photo.changes}
            </p>
          )}
        </article>
      ))}
    </section>
  )
}
