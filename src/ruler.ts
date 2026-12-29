export const FOV = 40

/** Metres covered by one CSS pixel, in the plane through the middle of the picture. */
export function metresPerPixel(distance: number, heightPx: number): number {
  return (2 * distance * Math.tan((FOV * Math.PI) / 360)) / heightPx
}

const UNITS = [
  { name: 'm', size: 1 },
  { name: 'cm', size: 1e-2 },
  { name: 'mm', size: 1e-3 },
  { name: 'µm', size: 1e-6 },
  { name: 'nm', size: 1e-9 },
]

export function unitFor(length: number) {
  return UNITS.find((u) => length >= u.size * 0.9999) ?? UNITS[UNITS.length - 1]
}

/** The smallest 1, 2 or 5 times a power of ten that is at least this long. */
export function niceStep(length: number): number {
  const power = 10 ** Math.floor(Math.log10(length))
  for (const m of [1, 2, 5, 10]) if (m * power >= length * 0.9999) return m * power
  return 10 * power
}

export function format(length: number): string {
  const unit = unitFor(length)
  return `${Number((length / unit.size).toPrecision(2))} ${unit.name}`
}

/** For the DNA of the model: two digits, and whole centimetres from one metre on, as people say it. */
export function formatLong(length: number): string {
  return length >= 1 ? `${Math.round(length * 100)} cm` : format(length)
}

export interface Tick {
  px: number
  /** Only the big ticks have one. */
  label?: string
}

/** Ticks for a ruler of a fixed width in pixels. Only the marks move, so it never jumps. */
export function ticks(perPixel: number, widthPx: number, labelPx = 58): Tick[] {
  const step = niceStep(perPixel * labelPx)
  // One unit for the whole ruler: the largest that fits into it.
  const unit = unitFor(perPixel * widthPx)
  const lead = Math.round(step / 10 ** Math.floor(Math.log10(step) + 1e-9))
  const parts = lead === 2 ? 4 : 5
  const list: Tick[] = []
  for (let i = 0; (i * step) / parts / perPixel <= widthPx + 0.01; i++) {
    const px = (i * step) / parts / perPixel
    const value = Number(((i / parts) * (step / unit.size)).toPrecision(6))
    list.push(i % parts ? { px } : { px, label: i === 0 ? '0' : `${value} ${unit.name}` })
  }
  return list
}
