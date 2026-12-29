// Every size the scenes are built from, in metres. The sources are in sources.ts.

export const MM = 1e-3
export const UM = 1e-6
export const NM = 1e-9
export const ANGSTROM = 1e-10

/** Means of 4,082 men, ANSUR II. */
export const MAN = {
  stature: 1.7562,
  headBreadth: 0.1543,
  headLength: 0.1995,
  pupils: 0.064,
  neckBaseGirth: 0.4346,
  neckGirth: 0.3976,
  neckBackHeight: 1.5173,
  shoulderHeight: 1.4407,
  shoulderBreadth: 0.5104,
  chestHeight: 1.2911,
  chestBreadth: 0.2894,
  chestDepth: 0.2538,
  waistHeight: 1.0565,
  waistBreadth: 0.3264,
  waistDepth: 0.2378,
  hipHeight: 0.8879,
  hipBreadth: 0.3457,
  hipDepth: 0.2458,
  crotchHeight: 0.8459,
  kneeHeight: 0.4884,
  ankleHeight: 0.0729,
  thighGirth: 0.6251,
  lowerThighGirth: 0.4093,
  calfGirth: 0.3923,
  ankleGirth: 0.2293,
  footLength: 0.2712,
  footBreadth: 0.1019,
  upperArm: 0.3637,
  upperArmGirth: 0.3581,
  forearmGirth: 0.3101,
  wristHeight: 0.8475,
  wristGirth: 0.1759,
  handLength: 0.1933,
  handBreadth: 0.0883,
  crestHeight: 1.0616,
  crestBreadth: 0.2754,
}

export const CREST_THICKNESS = 16.9 * MM
export const STRUT_THICKNESS = 118.81 * UM
export const STRUT_GAP = 509.79 * UM

export const FAT_CELL = 57 * UM
export const RED_CELL = 7.81 * UM
export const RED_CELL_THICKNESS = 2 * UM

export const CELL = 13.5 * UM
export const NUCLEUS = 8 * UM
/** Distance between the centre of the cell and the centre of its nucleus. Drawn by eye. */
export const NUCLEUS_OFFSET = 1.15 * UM

export const FIBRE = 24 * NM

export const CORE_BP = 147
export const LINKER_BP = 50
export const WRAP_RADIUS = 4.14 * NM
export const WRAP_PITCH = 2.62 * NM
export const WRAP_TURNS = 1.65

export const HELIX = 2.04 * NM
export const RISE = 0.34 * NM
export const BP_PER_TURN = 10.4
