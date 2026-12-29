// The shape of the man, in metres from the floor between his feet: one smooth surface around soft parts that melt into each other.
// Heights, widths and girths follow the measured means in sizes.ts; what lies between them is drawn by eye.
import { MAN } from '../sizes.ts'

export type Field = (x: number, y: number, z: number) => number
type V3 = [number, number, number]

interface Part {
  low: number
  high: number
  /** Distance to the part, for the side where x is above zero. */
  distance: Field
  /** How softly it melts into the parts before it. */
  soft: number | ((y: number) => number)
  /** Taken away instead of added. */
  hollow?: boolean
}

/** Much faster than Math.hypot, which guards against numbers that never occur here. */
const long = (a: number, b: number, c = 0) => Math.sqrt(a * a + b * b + c * c)

const step = (from: number, to: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - from) / (to - from)))
  return t * t * (3 - 2 * t)
}
const melt = (a: number, b: number, soft: number) => {
  const h = Math.max(soft - Math.abs(a - b), 0) / soft
  return Math.min(a, b) - (h * h * soft) / 4
}

const egg = ([cx, cy, cz]: V3, [hx, hy, hz]: V3): Pick<Part, 'low' | 'high' | 'distance'> => ({
  low: cy - hy,
  high: cy + hy,
  distance: (x, y, z) => {
    const [a, b, c] = [(x - cx) / hx, (y - cy) / hy, (z - cz) / hz]
    const k = long(a, b, c)
    const slope = long(a / hx, b / hy, c / hz)
    return slope < 1e-6 ? -Math.min(hx, hy, hz) : (k * (k - 1)) / slope
  },
})

/** A stick with round ends and a radius at each end. */
const stick = (a: V3, b: V3, ra: number, rb: number): Pick<Part, 'low' | 'high' | 'distance'> => {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
  const square = d[0] ** 2 + d[1] ** 2 + d[2] ** 2
  return {
    low: Math.min(a[1] - ra, b[1] - rb),
    high: Math.max(a[1] + ra, b[1] + rb),
    distance: (x, y, z) => {
      const [p, q, r] = [x - a[0], y - a[1], z - a[2]]
      const t = Math.min(1, Math.max(0, (p * d[0] + q * d[1] + r * d[2]) / square))
      return long(p - d[0] * t, q - d[1] * t, r - d[2] * t) - ra - (rb - ra) * t
    },
  }
}

const slab = ([cx, cy, cz]: V3, [hx, hy, hz]: V3, round: number): Pick<Part, 'low' | 'high' | 'distance'> => ({
  low: cy - hy,
  high: cy + hy,
  distance: (x, y, z) => {
    const [a, b, c] = [Math.abs(x - cx) - hx + round, Math.abs(y - cy) - hy + round, Math.abs(z - cz) - hz + round]
    return long(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) + Math.min(Math.max(a, b, c), 0) - round
  },
})

/** An upright shape from rings: height, middle (x, z), half the width and half the depth. */
const column = (rings: [number, number, number, number, number][]): Pick<Part, 'low' | 'high' | 'distance'> => {
  const sorted = [...rings].sort((a, b) => a[0] - b[0])
  const [low, high] = [sorted[0][0], sorted[sorted.length - 1][0]]
  const n = 240
  let table = Array.from({ length: n + 1 }, (_, i) => {
    const y = low + ((high - low) * i) / n
    const k = Math.max(1, sorted.findIndex((r) => r[0] >= y))
    const [a, b] = [sorted[k - 1], sorted[k]]
    const t = Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0])))
    return [1, 2, 3, 4].map((c) => a[c] + (b[c] - a[c]) * t)
  })
  // Averaging over about two centimetres rounds the corners between the rings.
  const reach = Math.max(1, Math.round((0.02 / (high - low)) * n))
  for (let pass = 0; pass < 3; pass++)
    table = table.map((_, i) => {
      const w = Math.min(reach, i, n - i)
      return [0, 1, 2, 3].map((c) => {
        let sum = 0
        for (let k = i - w; k <= i + w; k++) sum += table[k][c]
        return sum / (2 * w + 1)
      })
    })
  return {
    low,
    high,
    distance: (x, y, z) => {
      const at = Math.min(high, Math.max(low, y))
      const f = ((at - low) / (high - low)) * n
      const i = Math.min(n - 1, Math.floor(f))
      const [a, b, t] = [table[i], table[i + 1], f - i]
      const hx = a[2] + (b[2] - a[2]) * t
      const hz = a[3] + (b[3] - a[3]) * t
      const p = (x - a[0] - (b[0] - a[0]) * t) / hx
      const q = (z - a[1] - (b[1] - a[1]) * t) / hz
      const k = long(p, q)
      const slope = long(p / hx, q / hz)
      const d = slope < 1e-6 ? -Math.min(hx, hz) : (k * (k - 1)) / slope
      const past = Math.abs(y - at)
      return past === 0 ? d : d > 0 ? long(d, past) : past
    },
  }
}

const together = (parts: Part[]): Field => (px, y, z) => {
  const x = Math.abs(px)
  let d = 1
  for (const p of parts) {
    if (y < p.low - 0.07 || y > p.high + 0.07) continue
    const soft = typeof p.soft === 'number' ? p.soft : p.soft(y)
    const e = p.distance(x, y, z)
    d = p.hollow ? -melt(-d, e, soft) : melt(d, e, soft)
  }
  return d
}

const trunkAndLegs: Part[] = [
  {
    ...column([
      [0.835, 0, 0, 0.1, 0.075], [MAN.hipHeight, 0, -0.004, 0.163, 0.112], [0.98, 0, -0.002, 0.168, 0.118], [MAN.waistHeight, 0, -0.004, MAN.waistBreadth / 2 - 0.004, 0.111],
      // A lightly built chest: flatter than the measured mean, and in one line with the belly.
      [1.17, 0, -0.007, 0.149, 0.109], [MAN.chestHeight, 0, -0.009, 0.151, 0.111], [1.36, 0, -0.01, 0.154, 0.101], [1.41, 0, -0.01, 0.143, 0.086], [1.445, 0, -0.014, 0.103, 0.068], [1.48, 0, -0.014, 0.07, 0.06],
    ]),
    soft: 0.01,
  },
  {
    ...column([
      [0.9, 0.088, 0, 0.088, 0.098], [0.8, 0.09, 0, 0.0935, 0.0995], [0.7, 0.09, 0.002, 0.084, 0.09], [0.6, 0.089, 0.002, 0.071, 0.076], [0.53, 0.088, 0.002, 0.061, 0.065], [MAN.kneeHeight, 0.088, 0.002, 0.058, 0.063],
      [0.44, 0.088, -0.004, 0.053, 0.057], [0.36, 0.089, -0.012, 0.058, 0.063], [0.28, 0.088, -0.012, 0.05, 0.055], [0.18, 0.086, -0.01, 0.037, 0.042], [0.11, 0.085, -0.01, 0.034, 0.039], [0.05, 0.085, -0.01, 0.035, 0.043],
    ]),
    soft: 0.045,
  },
  { ...egg([0.075, 0.895, -0.07], [0.075, 0.075, 0.054]), soft: 0.05 },
  { ...egg([0.088, 0.497, 0.05], [0.028, 0.036, 0.02]), soft: 0.03 },
]

const armsAndNeck: Part[] = [
  { ...stick([0.028, 1.515, -0.022], [0.165, 1.425, -0.014], 0.034, 0.037), soft: 0.045 },
  {
    ...column([
      [1.4, 0.195, -0.008, 0.05, 0.052], [1.36, 0.203, -0.008, 0.054, 0.06], [1.3, 0.214, -0.006, 0.05, 0.057], [1.23, 0.224, -0.004, 0.0475, 0.054], [1.15, 0.235, -0.006, 0.042, 0.046], [1.09, 0.243, -0.008, 0.04, 0.043],
      [1.04, 0.249, -0.002, 0.042, 0.046], [0.98, 0.255, 0.008, 0.037, 0.041], [0.9, 0.263, 0.022, 0.027, 0.032], [0.86, 0.267, 0.028, 0.022, 0.03], [0.825, 0.268, 0.032, 0.0175, 0.033],
    ]),
    // The arm grows softly out of the chest; further down the two stay apart.
    soft: (y) => 0.012 + 0.053 * step(1.2, 1.37, y),
  },
  { ...egg([0.2, 1.373, -0.006], [0.0545, 0.062, 0.06]), soft: 0.045 },
  { ...column([[1.43, 0, -0.018, 0.066, 0.064], [1.5, 0, -0.014, 0.06, 0.062], [1.56, 0, -0.006, 0.057, 0.061], [1.6, 0, 0, 0.054, 0.061]]), soft: 0.035 },
]

const finger = (z: number, length: number, radius: number): Part[] => [
  { ...stick([0.268, 0.756, z], [0.265, 0.75 - length * 0.5, z + 0.002], radius, radius * 0.96), soft: 0.007 },
  { ...stick([0.265, 0.75 - length * 0.5, z + 0.002], [0.257, 0.75 - length + radius, z + 0.003], radius * 0.96, radius * 0.8), soft: 0.004 },
]
const hands: Part[] = [
  { ...slab([0.268, 0.795, 0.036], [0.0125, 0.046, 0.0405], 0.0115), soft: 0.028 },
  ...finger(0.0655, 0.082, 0.0084),
  ...finger(0.046, 0.0935, 0.0088),
  ...finger(0.0265, 0.086, 0.0085),
  ...finger(0.0085, 0.068, 0.0074),
  { ...stick([0.264, 0.822, 0.058], [0.259, 0.785, 0.083], 0.0135, 0.0105), soft: 0.014 },
  { ...stick([0.259, 0.785, 0.083], [0.254, 0.753, 0.091], 0.0102, 0.0078), soft: 0.006 },
]

/** Feet point a little outwards. */
const turned = (part: Part): Part => {
  const [c, s] = [Math.cos(0.13), Math.sin(0.13)]
  return { ...part, distance: (x, y, z) => part.distance((x - 0.085) * c - z * s, y, (x - 0.085) * s + z * c) }
}
const feet: Part[] = (
  [
    { ...egg([0, 0.034, -0.03], [0.031, 0.036, 0.036]), soft: 0.03 },
    { ...stick([0, 0.066, 0.004], [-0.002, 0.03, 0.125], 0.035, 0.022), soft: 0.03 },
    { ...stick([0.012, 0.026, -0.01], [0.02, 0.021, 0.1], 0.023, 0.02), soft: 0.02 },
    { ...egg([0, 0.024, 0.128], [0.048, 0.023, 0.044]), soft: 0.025 },
    { ...egg([-0.027, 0.018, 0.179], [0.0135, 0.015, 0.027]), soft: 0.01 },
    { ...egg([-0.004, 0.0155, 0.178], [0.0095, 0.012, 0.024]), soft: 0.007 },
    { ...egg([0.0125, 0.0145, 0.17], [0.0092, 0.011, 0.022]), soft: 0.007 },
    { ...egg([0.0268, 0.0135, 0.159], [0.0088, 0.0105, 0.02]), soft: 0.007 },
    { ...egg([0.0395, 0.0125, 0.146], [0.0085, 0.01, 0.018]), soft: 0.007 },
  ] as Part[]
).map(turned)

const skull = egg([0, 1.662, -0.01], [MAN.headBreadth / 2, MAN.stature - 1.662, MAN.headLength / 2])
const head: Part[] = [
  { ...skull, soft: 0.02 },
  { ...egg([0, 1.598, 0.02], [0.0575, 0.064, 0.062]), soft: 0.04 },
  { ...egg([0, 1.547, 0.058], [0.023, 0.017, 0.019]), soft: 0.034 },
  // Cheeks, brow, eye sockets and lids.
  { ...egg([0.037, 1.612, 0.06], [0.022, 0.02, 0.016]), soft: 0.03 },
  { ...stick([0.012, 1.658, 0.082], [0.046, 1.658, 0.067], 0.006, 0.005), soft: 0.02 },
  { ...egg([0.0325, 1.6395, 0.093], [0.018, 0.0105, 0.0125]), soft: 0.012, hollow: true },
  { ...egg([0.0325, 1.6395, 0.0705], [0.0165, 0.0125, 0.0125]), soft: 0.005 },
  // A small plain nose, and lips.
  // Under its tip the nose slopes back to the lip, so there is no dark underside.
  { ...stick([0, 1.648, 0.0825], [0, 1.613, 0.0955], 0.0055, 0.0072), soft: 0.016 },
  { ...stick([0, 1.611, 0.0935], [0, 1.588, 0.0795], 0.0066, 0.0075), soft: 0.014 },
  { ...egg([0, 1.5815, 0.0805], [0.024, 0.0058, 0.0085]), soft: 0.01 },
  { ...egg([0, 1.5715, 0.0785], [0.021, 0.0062, 0.0085]), soft: 0.009 },
]
const ears: Part[] = [
  { ...egg([0.0775, 1.632, -0.01], [0.0075, 0.031, 0.0175]), soft: 0.007 },
  { ...egg([0.0865, 1.635, -0.006], [0.006, 0.019, 0.0095]), soft: 0.005, hollow: true },
]

const all = together([...trunkAndLegs, ...armsAndNeck, ...hands, ...feet, ...head, ...ears])
/** Distance to his skin; the soles are flat on the floor. */
export const skin: Field = (x, y, z) => Math.max(all(x, y, z), -y)

const lower = together(trunkAndLegs)
/** Short trousers: a little wider than the legs, and looser further down. Their ends are cut by the shader, along `SHORTS_ENDS`. */
export const shorts: Field = (x, y, z) => lower(x, y, z) - 0.006 - 0.012 * step(0.86, 0.64, y)
export const SHORTS_ENDS = 'min(p.y - 0.635, 0.972 - p.y)'

/** Height of the edge of the hair along the head: forehead, temples, over the ears, down to the neck. */
const HAIRLINE: [number, number][] = [[-0.12, 1.558], [-0.075, 1.568], [-0.048, 1.6], [-0.026, 1.645], [0.002, 1.65], [0.014, 1.632], [0.026, 1.64], [0.046, 1.69], [0.066, 1.7105], [0.09, 1.714]]
function hairline(z: number): number {
  const k = HAIRLINE.findIndex((h) => h[0] >= z)
  if (k === 0) return HAIRLINE[0][1]
  if (k < 0) return HAIRLINE[HAIRLINE.length - 1][1]
  const [a, b] = [HAIRLINE[k - 1], HAIRLINE[k]]
  return a[1] + (b[1] - a[1]) * step(a[0], b[0], z)
}
/** The same line for the shader, which cuts the hair along it. */
export const HAIR_ENDS = `p.y - (${HAIRLINE[0][1].toFixed(4)}${HAIRLINE.slice(1)
  .map(([z, y], i) => ` + ${(y - HAIRLINE[i][1]).toFixed(5)} * smoothstep(${HAIRLINE[i][0].toFixed(4)}, ${z.toFixed(4)}, p.z)`)
  .join('')})`

const scalp = together([...trunkAndLegs, ...armsAndNeck, ...head])
/** Short hair: it follows the head closely, thinnest at the hairline. */
export const hair: Field = (x, y, z) => {
  const above = Math.max(0, y - hairline(z))
  const strands = 0.0005 * Math.sin(Math.abs(x) * 260 + z * 90) * step(1.66, 1.7, y)
  return scalp(x, y, z) - Math.min(0.0045 + 0.0015 * step(1.7, 1.74, y) + strands, 0.0012 + 0.22 * above)
}

const n = (v: number) => v.toFixed(5)
/** Eyes, eyebrows and lips are painted on the surface by the shader, so they stay sharp at every size. */
export const FACE = `
  if (p.z > 0.04 && p.y > 1.55 && p.y < 1.69) {
    float side = abs(p.x);
    float blur = max(fwidth(p.y) + fwidth(p.x), 1e-5) * 0.7;
    // Lips, with a quiet line between them.
    float across = side / 0.0235;
    float bow = (1.0 - across * across);
    float mouth = 1.5768 + 0.0012 * across * across;
    float upper = mouth + 0.0062 * bow * (1.0 - 0.22 * exp(-side * side / 0.00002));
    float under = mouth - 0.0072 * bow;
    float lips = smoothstep(under - blur, under + blur, p.y) * (1.0 - smoothstep(upper - blur, upper + blur, p.y)) * step(across, 1.0);
    base = mix(base, vec3(0.56, 0.255, 0.235), lips * 0.62);
    base = mix(base, vec3(0.23, 0.09, 0.08), (1.0 - smoothstep(0.0006, 0.0006 + blur, abs(p.y - mouth))) * step(across, 0.98) * 0.75);
    // Eyebrows.
    float along = (side - 0.0145) / 0.036;
    float brow = 1.6592 + 0.0052 * sin(clamp(along, 0.0, 1.0) * 2.5);
    float width = 0.0029 * (1.0 - 0.6 * clamp(along, 0.0, 1.0));
    base = mix(base, vec3(0.105, 0.055, 0.032), (1.0 - smoothstep(width - blur * 0.5, width + blur, abs(p.y - brow))) * smoothstep(-0.03, 0.06, along) * (1.0 - smoothstep(0.9, 1.0, along)) * 0.85);
    // Eyes: white, a grey-blue iris, the pupil, a small light, and a darker upper lid.
    vec2 eye = vec2(side - 0.0325, p.y - ${n(1.6395)});
    float reach = 1.0 - (eye.x * eye.x) / (0.0142 * 0.0142);
    float top = 0.0056 * reach;
    float low = -0.0043 * reach;
    float open = smoothstep(low - blur * 0.5, low + blur * 0.5, eye.y) * (1.0 - smoothstep(top - blur * 0.5, top + blur * 0.5, eye.y)) * step(0.0, reach);
    float r = length(eye - vec2(-0.0004, 0.0006));
    vec3 ball = vec3(0.80, 0.79, 0.77);
    ball = mix(ball, vec3(0.17, 0.27, 0.34), 1.0 - smoothstep(0.0053 - blur * 0.5, 0.0053 + blur * 0.5, r));
    ball = mix(ball, vec3(0.012), 1.0 - smoothstep(0.0024 - blur * 0.5, 0.0024 + blur * 0.5, r));
    ball = mix(ball, vec3(0.95), 1.0 - smoothstep(0.0008, 0.0008 + blur, length(vec2(p.x - sign(p.x) * 0.0325, eye.y) - vec2(-0.0019, 0.0026))));
    base = mix(base, ball, open);
    base = mix(base, vec3(0.10, 0.055, 0.04), (1.0 - smoothstep(0.0006, 0.0006 + blur, abs(eye.y - top))) * step(0.0, reach) * 0.8);
  }
  // A little more blood in the cheeks, the nose and the ears.
  float warm = exp(-(pow(abs(p.x) - 0.04, 2.0) + pow(p.y - 1.607, 2.0)) / 0.0003) + exp(-(p.x * p.x + pow(p.y - 1.606, 2.0)) / 0.0001);
  base = mix(base, base * vec3(1.03, 0.90, 0.88), clamp(warm, 0.0, 1.0) * step(0.03, p.z) * 0.6);
`
