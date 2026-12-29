// How everything is drawn: matte surfaces, thin pale edges, see-through layers, cuts, and one soft light behind it all.
// The way of drawing is inspired by Visualize by Aaryan1524 (MIT), https://github.com/Aaryan1524/Visualize. None of its code is used.
import {
  AdditiveBlending, Color, DataTexture, DirectionalLight, FrontSide, Group, HemisphereLight, LinearFilter, Mesh, MeshLambertMaterial, MeshStandardMaterial, PlaneGeometry,
  Quaternion, ShaderMaterial, Sprite, SpriteMaterial, Vector3, Vector4, type Side,
} from 'three'
import { PHONE } from './phone.ts'

/** Shared by all materials, so that far things melt into the same light that is behind them. */
const shared = {
  uDeep: { value: new Color('#07080d') },
  uGlow: { value: new Color('#2c3040') },
  /** Middle of the picture (x, y), its height, and the width of an edge, all in real pixels. */
  uFrame: { value: new Vector4(1, 1, 1, 1) },
}

const BACKDROP = /* glsl */ `
uniform vec3 uDeep;
uniform vec3 uGlow;
uniform vec4 uFrame;
vec3 backdrop() {
  vec2 q = (gl_FragCoord.xy - uFrame.xy) / uFrame.z;
  // A little noise, so that the soft light has no visible steps.
  float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  return max(uDeep + uGlow * exp(-dot(q, q) * 4.2) + grain * 0.0012, 0.0);
}
`

const GRAIN = /* glsl */ `
float grainHash(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.zyx + 31.32);
  return fract((p.x + p.y) * p.z);
}
float grainNoise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = p - i;
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(grainHash(i), grainHash(i + vec3(1, 0, 0)), f.x), mix(grainHash(i + vec3(0, 1, 0)), grainHash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(grainHash(i + vec3(0, 0, 1)), grainHash(i + vec3(1, 0, 1)), f.x), mix(grainHash(i + vec3(0, 1, 1)), grainHash(i + vec3(1, 1, 1)), f.x), f.y),
    f.z);
}
float grainAt(vec3 p) { return 0.62 * grainNoise(p + 40.0) + 0.38 * grainNoise(p * 2.7 + 90.0); }
`

/** The colour of the light at every stop of the journey. */
const GLOWS = ['#343a4c', '#3a3538', '#4a3623', '#4c272c', '#482734', '#322b5a', '#222e5c', '#1f3759', '#1c4056', '#28404f'].map((c) => new Color(c))

/** The light of stop t, also between two stops. */
export function setLight(t: number) {
  const i = Math.min(Math.floor(t), GLOWS.length - 2)
  shared.uGlow.value.lerpColors(GLOWS[i], GLOWS[i + 1], Math.min(1, t - i))
}

export function setFrame(middleX: number, middleY: number, height: number, edge: number) {
  shared.uFrame.value.set(middleX, middleY, height, edge)
}

/** Fills the picture behind everything else. */
export function backdrop(): Mesh {
  const mesh = new Mesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({
      uniforms: shared,
      vertexShader: 'void main() { gl_Position = vec4(position.xy, 1.0, 1.0); }',
      fragmentShader: `${BACKDROP}
void main() {
  gl_FragColor = vec4(backdrop(), 1.0);
  #include <colorspace_fragment>
}`,
      depthTest: false,
      depthWrite: false,
    }),
  )
  mesh.frustumCulled = false
  mesh.renderOrder = -100
  return mesh
}

/** Four soft lights that turn with the camera: key, fill, one from behind for the outlines, and sky. */
export function lights(): Group {
  const rig = new Group()
  for (const [color, strength, at] of [
    ['#fff0df', 2.5, [-0.65, 0.85, 0.9]],
    ['#bccdff', 0.6, [0.95, 0.1, 0.65]],
    ['#ffdcc0', 1.5, [0.5, 0.7, -0.9]],
  ] as [string, number, [number, number, number]][]) {
    const light = new DirectionalLight(color, strength)
    light.position.set(...at)
    rig.add(light)
  }
  rig.add(new HemisphereLight('#e6ebff', '#4a3f4c', 0.8))
  return rig
}

export interface Look {
  side?: Side
  /** Strength of the thin line around the outline and along cuts, 0 to 1. */
  edge?: number
  /** Strength of the soft light at the outline. */
  rim?: number
  /** See-through in the middle and denser at the outline. The number is how solid the middle is. */
  glass?: number
  /** GLSL for a distance at the point p of the geometry. Where it is below zero, nothing is drawn. */
  cut?: string
  /** GLSL for a factor on the colour at p, for soft shade in corners. */
  shade?: string
  /** For boxes of size 1: lines along their edges. */
  box?: boolean
  vertexColors?: boolean
  /** How quickly the thing melts into the light behind it with depth. */
  haze?: number
  /** A soft uneven surface: how many grains fit into one unit of the geometry, and how strong they are. */
  grain?: [number, number]
  /** GLSL that changes `base`, the colour at the point p. */
  paint?: string
  /** Keeps its own colour: the light behind the picture does not tint it. */
  ownColor?: boolean
  /** The edge of the cut is smoothed like the edge of a shape, not only pixel by pixel. */
  cleanCut?: boolean
  /** For flat squares: each one shows a perfectly round, slightly uneven ball. The number is how uneven. */
  ball?: number
}

/** A square that turns to the camera, as large as the ball looks from there. */
const BALL_PLACE = /* glsl */ `
vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
{
  float size = length(modelViewMatrix[0].xyz) * length(instanceMatrix[0].xyz);
  float away = length(mvPosition.xyz);
  vBallZ = -mvPosition.xyz / away;
  vBallX = normalize(cross(vec3(0.0, 1.0, 0.0), vBallZ));
  vBallY = cross(vBallZ, vBallX);
  vBallAt = position.xy * 1.12;
  vBallSeed = instanceMatrix[3].xyz * 0.37;
  size *= away / sqrt(max(away * away - size * size, away * away * 0.05));
  mvPosition.xyz += (vBallX * vBallAt.x + vBallY * vBallAt.y) * size;
}
gl_Position = projectionMatrix * mvPosition;
`
const BALL_VARYINGS = 'varying vec3 vBallX;\nvarying vec3 vBallY;\nvarying vec3 vBallZ;\nvarying vec2 vBallAt;\nvarying vec3 vBallSeed;'

/** Phones calculate the light in a simpler way, without any shine. */
export type Matte = MeshStandardMaterial | MeshLambertMaterial

export function matte(color: string, look: Look = {}): Matte {
  const { side = FrontSide, edge = 0.5, rim = 0.22, glass, cut, shade, box = false, vertexColors = false, haze = 0.42, grain, paint, ownColor = false, cleanCut = false, ball } = look
  const material: Matte = PHONE ? new MeshLambertMaterial({ color, side, vertexColors }) : new MeshStandardMaterial({ color, side, roughness: 0.86, metalness: 0, vertexColors })
  if (glass !== undefined) {
    material.transparent = true
    material.depthWrite = false
    material.userData.seeThrough = true
  }
  // Round edges are made of partly covered pixels, which the smoothing of the picture can use.
  if (ball !== undefined && glass === undefined) material.alphaToCoverage = true
  if (cleanCut) material.alphaToCoverage = material.userData.cleanCut = true
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPlace;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPlace = position;')
    if (ball !== undefined)
      shader.vertexShader = shader.vertexShader
        .replace('varying vec3 vPlace;', `varying vec3 vPlace;\n${BALL_VARYINGS}`)
        .replace('#include <project_vertex>', BALL_PLACE)
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vPlace;
${BACKDROP}
${cut ? `float cutAt(vec3 p) { return ${cut}; }` : ''}
${shade ? `float shadeAt(vec3 p) { return ${shade}; }` : ''}
${grain || ball !== undefined ? GRAIN : ''}
${ball === undefined ? '' : BALL_VARYINGS}
${paint ? `vec3 paintAt(vec3 p, vec3 base) { ${paint}\nreturn base; }` : ''}`,
      )
      .replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>
${cut ? 'float cutAway = cutAt(vPlace);\nfloat cutStep = fwidth(cutAway);\nif (cutAway < ' + (cleanCut ? '-0.5 * cutStep' : '0.0') + ') discard;' : ''}
${
  ball === undefined
    ? ''
    : `float fromMiddle = length(vBallAt);
vec3 towards = normalize((vec4(vBallX * vBallAt.x + vBallY * vBallAt.y + vBallZ * 1e-4, 0.0) * viewMatrix).xyz);
float reach = 1.0 + ${ball.toFixed(3)} * (grainNoise(towards * 1.3 + vBallSeed + 50.0) - 0.5);
vec2 onBall = vBallAt / reach;
float ballEdge = (1.0 - length(onBall)) / max(fwidth(length(onBall)), 1e-5);
if (ballEdge < -0.5) discard;`
}`,
      )
      .replace('#include <color_fragment>', `#include <color_fragment>\n${paint ? 'diffuseColor.rgb = paintAt(vPlace, diffuseColor.rgb);' : ''}`)
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
${ball === undefined ? '' : 'normal = normalize(vBallX * onBall.x + vBallY * onBall.y + vBallZ * sqrt(max(1.0 - dot(onBall, onBall), 0.0004)));'}`,
      )
      .replace(
        '#include <opaque_fragment>',
        // Written out, not included, so that a thing that starts to fade needs no new program in the middle of the flight.
        `gl_FragColor = vec4(outgoingLight, diffuseColor.a);
{
  float facing = abs(dot(normal, normalize(vViewPosition)));
  // Close to an outline this is the distance to it in pixels, so the line has the same width at every scale.
  float pixels = 0.5 * facing / max(fwidth(facing), 1e-5);
  ${ball === undefined ? '' : 'pixels = max(ballEdge, 0.0);'}
  ${cut ? 'pixels = min(pixels, cutAway / max(cutStep, 1e-12));' : ''}
  ${
    box
      ? `vec3 inner = 0.5 - abs(vPlace);
  inner = max(inner, 0.0) / max(fwidth(vPlace), 1e-6);
  inner = mix(inner, vec3(0.0), lessThan(0.5 - abs(vPlace), vec3(1e-4)));
  pixels = min(pixels, max(min(inner.x, inner.y), min(max(inner.x, inner.y), inner.z)));`
      : ''
  }
  float line = ${edge.toFixed(3)} * (1.0 - smoothstep(uFrame.w * 0.6, uFrame.w * 1.5, pixels));
  float outline = pow(1.0 - facing, 3.0);
  vec3 lit = gl_FragColor.rgb;
  ${shade ? 'lit *= shadeAt(vPlace);' : ''}
  ${
    grain
      ? `{
    vec3 g = vPlace * ${grain[0].toFixed(3)};
    // Where the grains get smaller than a pixel they fade out, so nothing flickers.
    float seen = 1.0 - smoothstep(0.35, 1.1, length(fwidth(g)));
    ${
      PHONE
        ? `lit *= 1.0 + ${grain[1].toFixed(3)} * seen * (grainNoise(g + 40.0) - 0.5);`
        : `float here = grainAt(g);
    lit *= 1.0 + ${grain[1].toFixed(3)} * seen * ((here - 0.5) + 1.8 * (here - grainAt(g + vec3(0.22, -0.3, -0.24))));`
    }
  }`
      : ''
  }
  lit += (diffuseColor.rgb * 0.6 + ${ownColor ? 'vec3(dot(uGlow, vec3(0.33)))' : 'uGlow'}) * outline * ${rim.toFixed(3)};
  lit = mix(lit, vec3(0.86, 0.88, 0.95), line);
  ${glass === undefined ? '' : `gl_FragColor.a *= max(mix(${glass.toFixed(3)}, 1.0, pow(1.0 - facing, 2.2)), line);`}
  ${cut && cleanCut ? 'gl_FragColor.a *= clamp(cutAway / max(cutStep, 1e-12) + 0.5, 0.0, 1.0);' : ''}
  ${ball === undefined ? '' : 'gl_FragColor.a *= clamp(ballEdge + 0.5, 0.0, 1.0);'}
  // One unit is the distance to the middle of the picture, at every scale.
  float haze = vViewPosition.z * ${haze.toFixed(3)};
  gl_FragColor.rgb = mix(backdrop(), lit, exp(-haze * haze));
}`,
      )
  }
  material.customProgramCacheKey = () => JSON.stringify([edge, rim, glass, cut, shade, box, haze, grain, paint, ownColor, cleanCut, ball])
  return material
}

/** For walls seen from inside: quiet and without lines. */
export const inner = (color: string, look: Look = {}) => matte(color, { edge: 0, rim: 0, ...look })

let soft: DataTexture | undefined
function softBall(): DataTexture {
  if (soft) return soft
  const n = 128
  const data = new Uint8Array(n * n * 4)
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const r = Math.min(1, Math.hypot(x + 0.5 - n / 2, y + 0.5 - n / 2) / (n / 2))
      data.fill(Math.round(255 * (1 - r * r) ** 3), (y * n + x) * 4, (y * n + x) * 4 + 4)
    }
  soft = new DataTexture(data, n, n)
  soft.minFilter = soft.magFilter = LinearFilter
  soft.needsUpdate = true
  return soft
}

/** A soft ball of light. */
export function glow(color: string, at: Vector3, radius: number): Sprite {
  const material = new SpriteMaterial({ map: softBall(), color, blending: AdditiveBlending, depthWrite: false, transparent: true })
  material.userData.seeThrough = true
  const sprite = new Sprite(material)
  sprite.position.copy(at)
  sprite.scale.setScalar(2 * radius)
  sprite.renderOrder = 5
  return sprite
}

const num = (n: number) => n.toFixed(6)
export const vec = (v: Vector3) => `vec3(${num(v.x)}, ${num(v.y)}, ${num(v.z)})`

/** A corner cut out of a solid, as in a model of the inside of the Earth. It opens towards `open`. */
export class Corner {
  readonly at: Vector3
  readonly axes: Vector3[]
  constructor(at: Vector3, open: Vector3) {
    this.at = at
    const diagonal = new Vector3(1, 1, 1).normalize()
    const turn = new Quaternion().setFromUnitVectors(diagonal, open.clone().normalize())
    this.axes = [new Vector3(1, 0, 0), new Vector3(0, 1, 0), new Vector3(0, 0, 1)].map((a) => a.applyQuaternion(turn))
    // Turn it so that one face lies below, like a floor.
    const along = open.clone().normalize()
    const up = new Vector3(0, 1, 0).projectOnPlane(along)
    const floor = this.axes[1].clone().projectOnPlane(along)
    const angle = Math.atan2(floor.clone().cross(up).dot(along), floor.dot(up))
    for (const a of this.axes) a.applyAxisAngle(along, angle)
  }
  private side(i: number) {
    return `dot(p - ${vec(this.at)}, ${vec(this.axes[i])})`
  }
  /** Keeps what is outside the corner. */
  get outside() {
    return `-min(min(${this.side(0)}, ${this.side(1)}), ${this.side(2)})`
  }
  /** Keeps only what was cut out. */
  get removed() {
    return `min(min(${this.side(0)}, ${this.side(1)}), ${this.side(2)})`
  }
  /** On the plane of face i: keeps the part that belongs to the face. */
  face(i: number) {
    return `min(${this.side((i + 1) % 3)}, ${this.side((i + 2) % 3)})`
  }
}
