// Every size the scenes are built from, in metres. The sources are in sources.ts.

export const MM = 1e-3
export const UM = 1e-6
export const NM = 1e-9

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

/** The rim of the hip bone at its thickest point in front, the iliac tubercle. */
export const CREST_THICKNESS = 16.9 * MM
/** Thickness every 2 cm along the rim, from its front end, in 85 male hip bones: of the rim, and of the blade 2.5 cm below it. */
export const RIM_PROFILE = [8.8, 11.8, 13.5, 15.2, 11.9, 8.9, 8.5, 10.1, 12.5, 15.0, 16.5].map((mm) => mm * MM)
export const BLADE_PROFILE = [8.4, 8.5, 8.8, 8.1, 5.5, 4.2, 5.8, 9.9, 12.7, 14.8, 15.9].map((mm) => mm * MM)
/** Mean length of the rim in the same bones, right and left. */
export const RIM_LENGTH = 0.219
export const STRUT_THICKNESS = 118.81 * UM
export const STRUT_GAP = 509.79 * UM

export const FAT_CELL = 57 * UM
export const RED_CELL = 7.81 * UM
export const RED_CELL_THICKNESS = 2 * UM

export const CELL = 13.5 * UM
export const NUCLEUS = 8 * UM
/** Distance between the centre of the cell and the centre of its nucleus. Drawn by eye. */
export const NUCLEUS_OFFSET = 1.15 * UM

/** All the DNA in one cell of a man, stretched out. */
export const DNA_LENGTH = 2.05

export const FIBRE = 24 * NM

/** Width of the double helix where it is drawn as a plain tube. Its other sizes are measured in the structure files. */
export const HELIX = 2.04 * NM

/** Radii of the atoms, van der Waals. */
export const VAN_DER_WAALS = { C: 0.17 * NM, N: 0.155 * NM, O: 0.152 * NM, P: 0.18 * NM }
