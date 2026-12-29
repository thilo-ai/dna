// Scale 1, metres: the man, and the rim of his hip bone inside him.
import { BackSide, BoxGeometry, CatmullRomCurve3, Group, Mesh, SphereGeometry, TubeGeometry, Vector3, type Material } from 'three'
import { BODY_TURN, HIP } from '../path.ts'
import { CREST_THICKNESS, MAN } from '../sizes.ts'
import { dark, flat, tapered, type Ring, type Scene } from './kit.ts'

const round = (girth: number) => girth / (2 * Math.PI)

export function crestCurve(side: number): CatmullRomCurve3 {
  return new CatmullRomCurve3(
    [[0.1, 0.965, 0.072], [0.117, 1.012, 0.064], [HIP.x, HIP.y, HIP.z], [0.115, 1.032, -0.024], [0.078, 1.008, -0.065], [0.042, 0.985, -0.078]].map(
      ([x, y, z]) => new Vector3(x * side, y, z),
    ),
  )
}

export function body(): Scene {
  const skin = flat('#edc4a6')
  const hair = flat('#5d3a22')
  const cloth = flat('#3f5673')
  const dot = flat('#3b2a20')
  const lips = flat('#c98a77')
  const man = new Group()
  const ball = new SphereGeometry(1, 32, 24)
  const addBall = (material: Material, at: [number, number, number], half: [number, number, number]) => {
    const mesh = new Mesh(ball, material)
    mesh.position.set(...at)
    mesh.scale.set(...half)
    man.add(mesh)
    return mesh
  }
  const addBox = (material: Material, at: [number, number, number], size: [number, number, number]) => {
    const mesh = new Mesh(new BoxGeometry(...size), material)
    mesh.position.set(...at)
    man.add(mesh)
    return mesh
  }
  const ring = (x: number, y: number, z: number, half: number, depth = half): Ring => ({ at: [x, y, z], half: [half, depth] })

  const neck = round(MAN.neckGirth)
  man.add(
    tapered(
      [
        ring(0, MAN.crotchHeight, 0, 0.13, 0.09),
        ring(0, MAN.hipHeight, 0, MAN.hipBreadth / 2, MAN.hipDepth / 2),
        ring(0, 0.98, 0, 0.17, 0.121),
        ring(0, MAN.waistHeight, 0, MAN.waistBreadth / 2, MAN.waistDepth / 2),
        ring(0, 1.17, 0, 0.153, 0.119),
        ring(0, MAN.chestHeight, 0, MAN.chestBreadth / 2 + 0.012, MAN.chestDepth / 2),
        ring(0, 1.37, 0, 0.172, 0.105),
        ring(0, 1.42, 0, 0.152, 0.082),
        ring(0, MAN.shoulderHeight + 0.012, -0.004, 0.115, 0.07),
        ring(0, 1.482, -0.006, round(MAN.neckBaseGirth), round(MAN.neckBaseGirth)),
        ring(0, MAN.neckBackHeight, 0, neck),
        ring(0, 1.585, 0.006, neck * 0.96),
      ],
      skin,
    ),
  )

  // Head: a ball as wide and long as measured. The top of it is at the measured height.
  const headHalf = 0.115
  const headY = MAN.stature - headHalf
  addBall(skin, [0, headY, 0.012], [MAN.headBreadth / 2, headHalf, MAN.headLength / 2])
  const cap = new Mesh(new SphereGeometry(1, 32, 16, 0, 2 * Math.PI, 0, Math.PI * 0.5), hair)
  cap.position.set(0, headY + 0.018, 0.001)
  cap.scale.set(MAN.headBreadth / 2 + 0.007, headHalf - 0.011, MAN.headLength / 2 + 0.004)
  cap.rotation.x = -0.42
  man.add(cap)
  for (const side of [-1, 1]) {
    addBall(flat('#f7f3ee'), [(side * MAN.pupils) / 2, headY - 0.006, 0.0945], [0.0125, 0.008, 0.009])
    addBall(dot, [(side * MAN.pupils) / 2, headY - 0.006, 0.1015], [0.0055, 0.0055, 0.004])
    addBox(hair, [side * 0.033, headY + 0.015, 0.1005], [0.031, 0.005, 0.008]).rotation.y = side * 0.32
    addBall(skin, [side * 0.078, headY - 0.012, 0], [0.01, 0.031, 0.018])
  }
  addBall(skin, [0, headY - 0.03, 0.112], [0.012, 0.018, 0.014])
  addBox(lips, [0, headY - 0.063, 0.094], [0.044, 0.007, 0.01])

  const shorts: Ring[] = [
    ring(0, MAN.crotchHeight - 0.02, 0, 0.176, 0.12),
    ring(0, MAN.hipHeight, 0, 0.182, 0.13),
    ring(0, 0.965, 0, 0.178, 0.127),
  ]
  man.add(tapered(shorts, cloth))

  for (const side of [-1, 1]) {
    const thigh = round(MAN.thighGirth)
    const legX = side * (MAN.hipBreadth / 2 - thigh + 0.012)
    man.add(
      tapered(
        [
          ring(legX, 0.89, 0, thigh * 0.96),
          ring(legX, 0.78, 0, thigh),
          ring(legX, 0.6, 0, round(MAN.lowerThighGirth) * 1.12),
          ring(legX, MAN.kneeHeight, 0, round(MAN.lowerThighGirth) * 0.93),
          ring(legX, 0.35, -0.008, round(MAN.calfGirth)),
          ring(legX, 0.2, -0.004, round(MAN.calfGirth) * 0.76),
          ring(legX, MAN.ankleHeight + 0.03, 0, round(MAN.ankleGirth)),
          ring(legX, 0.03, 0, round(MAN.ankleGirth)),
        ],
        skin,
      ),
    )
    man.add(tapered([ring(legX, 0.63, 0, 0.098), ring(legX, 0.86, 0, thigh + 0.007)], cloth))
    addBox(skin, [legX, 0.034, 0.075], [MAN.footBreadth * 0.96, 0.068, MAN.footLength])

    const armRadius = round(MAN.upperArmGirth)
    const shoulder = MAN.shoulderBreadth / 2 - armRadius
    const elbowY = MAN.shoulderHeight - MAN.upperArm
    addBall(skin, [side * shoulder, MAN.shoulderHeight - armRadius, 0], [armRadius, armRadius, armRadius])
    man.add(
      tapered(
        [
          ring(side * shoulder, MAN.shoulderHeight - armRadius, 0, armRadius),
          ring(side * (shoulder + 0.014), 1.2, 0, armRadius * 0.88),
          ring(side * (shoulder + 0.027), elbowY, 0, 0.043),
          ring(side * (shoulder + 0.033), elbowY - 0.055, 0.004, round(MAN.forearmGirth)),
          ring(side * (shoulder + 0.045), MAN.wristHeight, 0.014, round(MAN.wristGirth)),
        ],
        skin,
      ),
    )
    addBall(skin, [side * (shoulder + 0.045), MAN.wristHeight, 0.014], [0.029, 0.029, 0.029])
    addBox(skin, [side * (shoulder + 0.048), MAN.wristHeight - MAN.handLength / 2, 0.016], [0.03, MAN.handLength, MAN.handBreadth])
  }

  const bone = flat('#e9dfc6')
  const boneInside = dark('#1d1410', BackSide)
  const radius = CREST_THICKNESS / 2
  const skeleton = new Group()
  for (const side of [-1, 1]) {
    const curve = crestCurve(side)
    const tube = new TubeGeometry(curve, 90, radius, 28)
    skeleton.add(new Mesh(tube, bone))
    if (side === 1) skeleton.add(new Mesh(tube, boneInside))
    for (const end of [0, 1]) {
      const tip = new Mesh(new SphereGeometry(radius, 24, 16), bone)
      tip.position.copy(curve.getPoint(end))
      skeleton.add(tip)
    }
  }

  const group = new Group()
  const placed = new Group()
  placed.add(man, skeleton)
  man.position.copy(HIP).negate()
  skeleton.position.copy(HIP).negate()
  placed.rotation.y = BODY_TURN
  group.add(placed)
  man.traverse((o) => {
    if (o instanceof Mesh) o.renderOrder = 10
  })
  const seen = new Set<Material>()
  man.traverse((o) => {
    if (o instanceof Mesh) seen.add(o.material as Material)
  })
  return {
    name: 'body',
    group,
    unit: 1,
    size: MAN.stature,
    cover: bone,
    fades: [
      ...[...seen].map((material) => ({ material, stops: [[1.5, 1], [0.55, 0.36], [0.22, 0.2], [0.06, 0]] as [number, number][] })),
      { material: bone, stops: [[0.05, 1], [0.013, 0]] },
      { material: boneInside, stops: [[0.004, 1], [0.0012, 0]] },
    ],
  }
}
