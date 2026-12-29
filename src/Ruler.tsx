import { useEffect, useRef, type RefObject } from 'react'
import { format, ticks } from './ruler.ts'

export type DrawRuler = (metresPerPixel: number) => void

const HEIGHT = 46

/** A ruler of fixed width. While the camera moves, only its marks move. */
export function Ruler({ drawRef }: { drawRef: RefObject<DrawRuler | null> }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const total = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const el = canvas.current!
    const context = el.getContext('2d')!
    drawRef.current = (perPixel) => {
      const width = el.clientWidth
      const ratio = devicePixelRatio
      if (el.width !== Math.round(width * ratio)) {
        el.width = Math.round(width * ratio)
        el.height = Math.round(HEIGHT * ratio)
      }
      context.setTransform(ratio, 0, 0, ratio, 0, 0)
      context.clearRect(0, 0, width, HEIGHT)
      context.fillStyle = context.strokeStyle = '#f3efe6'
      context.font = `500 13px ${getComputedStyle(el).fontFamily}`
      // Room at the sides for half a label.
      const left = 8
      const length = width - left - 34
      context.fillRect(left, 30, length, 1.5)
      for (const { px, label } of ticks(perPixel, length)) {
        context.fillRect(left + px - 0.75, label === undefined ? 24 : 18, 1.5, label === undefined ? 6 : 12)
        if (label === undefined) continue
        context.textAlign = px === 0 ? 'left' : 'center'
        context.fillText(label, px === 0 ? left - 3 : left + px, 12)
      }
      total.current!.textContent = `The whole ruler is ${format(length * perPixel)}`
    }
    return () => {
      drawRef.current = null
    }
  }, [drawRef])

  return (
    <div className="ruler">
      <canvas ref={canvas} style={{ height: HEIGHT }} aria-hidden="true" />
      <span ref={total} className="ruler-total" />
    </div>
  )
}
