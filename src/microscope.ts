// "Under the microscope": for every stop a real picture beside ours at the same scale, or how the shape was measured.
// The photos lie in src/microscope. Each is cut out of the published figure, and the large ones are made smaller; the README says how.
import { TARGET_AXIS } from './dna.ts'
import { inBody } from './path.ts'
import chromatin from './microscope/chromatin.jpg'
import erythroblast from './microscope/erythroblast.jpg'
import helix from './microscope/helix.jpg'
import hipbone from './microscope/hipbone.jpg'
import marrow from './microscope/marrow.jpg'
import nucleosome from './microscope/nucleosome.jpg'
import nucleus from './microscope/nucleus.jpg'
import sponge from './microscope/sponge.jpg'

export interface Photo {
  src: string
  /** For visitors who cannot see it. */
  alt: string
  /** Its width in metres, where it is narrower than the frame of the two pictures. */
  width?: number
  author: string
  /** Where it was published. */
  source: string
  link: string
  licence: string
  licenceLink?: string
  /** What we did to it. */
  changes: string
}

export interface Compared {
  /** The stop of the journey, counted from 0. */
  stop: number
  text: string
  /** Without a photo there is only the text: how the shape was measured. */
  photo?: Photo
  /** Both pictures are this many metres wide. */
  field: number
  /** The line under both pictures: its length in metres and what it says. */
  bar: [number, string]
  /** Our picture is taken at the stop, with its middle moved by this many widths to the right and up. */
  shift?: [number, number]
  /** The side from which our picture is taken, where that is not the side of the journey. */
  from?: [number, number, number]
}

const BY = { licence: 'CC BY 4.0', licenceLink: 'https://creativecommons.org/licenses/by/4.0/' }
const DUSSOUCHAUD = {
  author: 'Alice Dussouchaud, Julieta Jacob, Charles Secq, Jean-Marc Verbavatz, Martina Moras, Jérôme Larghero, Claudio M. Fader, Mariano A. Ostuni and Sophie D. Lefevre',
  link: 'https://doi.org/10.3389/fphys.2021.791691',
  ...BY,
}

export const COMPARED: Compared[] = [
  {
    stop: 0,
    text: 'No photo can show him, because he is an average. 4,082 soldiers were measured by hand, with measuring rods, callipers and tapes, and each of his sizes is the mean of theirs.',
    field: 0,
    bar: [0, ''],
  },
  {
    stop: 1,
    text: 'An X-ray picture of the pelvis of an adult, cut down to one hip bone: the broad blade with its thick rim on top, and below it the joint with the thigh bone. Bone is bright because it stops more of the rays. The shadow is larger than the bone, by something between a tenth and a fifth, because the bone lies some way in front of the plate that catches the rays. This is a right hip bone; ours is the left one, seen through the opening in the body. Our blade is narrower: only its rim is measured, and its outline is drawn by eye. The picture comes from a public archive of medical pictures of cancer patients, without anything that tells who the person is.',
    photo: {
      src: hipbone,
      alt: 'X-ray picture: the broad, fan-shaped blade of a hip bone, bright against grey, with the round head of the thigh bone below it and the spine beside it.',
      author: 'Cancer Moonshot Biobank',
      source: 'Cancer Moonshot Biobank, Multiple Myeloma Collection (CMB-MML), case MSB-03406. The Cancer Imaging Archive, 2022',
      link: 'https://doi.org/10.7937/szkb-sw39',
      ...BY,
      changes: 'Converted from the file of the archive, cut out and made smaller.',
    },
    field: 0.1806,
    bar: [0.05, '5 cm'],
    // Like the X-ray: straight from the front, with the blade of the hip bone in the middle.
    from: inBody(0, 0, 1).toArray(),
    shift: [0.46, -0.36],
  },
  {
    stop: 2,
    text: 'A slice through a small plug of bone from the hip of a woman, made with X-rays in a scanner for very small things (micro-CT). Bone is light, and the dark gaps hold the marrow. A slice cuts the struts across, so they show as bands; many of them are plates, not rods. The bands are about 0.1 to 0.3 mm thick, and our struts are drawn 0.18 mm thick. The white box and the letter are marks of the authors.',
    photo: {
      src: sponge,
      alt: 'Round grey picture: light, branching bands of bone with dark gaps between them.',
      author: 'Elliott Goff, Federica Buccino, Chiara Bregoli, Jonathan P. McKinley, Basil Aeppli, Robert R. Recker, Elizabeth Shane, Adi Cohen, Gisela Kuhn and Ralph Müller',
      source: 'Large-scale quantification of human osteocyte lacunar morphological biomarkers as assessed by ultra-high-resolution desktop micro-computed tomography. Bone 152, 2021, figure 1D',
      link: 'https://doi.org/10.1016/j.bone.2021.116094',
      ...BY,
      changes: 'Cut out.',
    },
    field: 4.083e-3,
    bar: [1e-3, '1 mm'],
  },
  {
    stop: 3,
    text: 'A thin slice of the bone marrow of a 50-year-old woman, stained, under a light microscope. The white holes are fat cells, which the preparation empties. The pink band is a strut of bone. The cells lie tightly packed; ours are opened like a funnel. An island cannot be made out at this size.',
    photo: {
      src: marrow,
      alt: 'Stained slice of bone marrow: round white holes of fat cells between many small cells with dark nuclei, and a pink band of bone.',
      author: 'Elena Marinelli Busilacchi, Erika Morsia and Antonella Poloni',
      source: 'Bone Marrow Adipose Tissue. Cells 13, 2024, figure 1',
      link: 'https://doi.org/10.3390/cells13090724',
      ...BY,
      changes: 'Cut out and made smaller.',
    },
    field: 293e-6,
    bar: [100e-6, '100 µm'],
  },
  {
    stop: 4,
    text: 'A very thin slice through an erythroblast of the same stage as ours, in an electron microscope. The cell was grown in a dish from the blood of an umbilical cord. It is about 8 µm across, ours 13.5 µm: ours has the width of cells spread flat on glass, which look larger, and a slice seldom passes through the widest part. The dark ovals are mitochondria, smaller than ours. The boxes and arrows are marks of the authors.',
    photo: {
      src: erythroblast,
      alt: 'Electron micrograph of one cell with an uneven outline, a large nucleus with dark patches along its wall, and small dark ovals around it.',
      width: 9.54e-6,
      source: 'Transmission Electron Microscopy to Follow Ultrastructural Modifications of Erythroblasts Upon ex vivo Human Erythropoiesis. Frontiers in Physiology 12, 2022, figure 4A',
      ...DUSSOUCHAUD,
      changes: 'Cut out and made smaller.',
    },
    field: 15e-6,
    bar: [5e-6, '5 µm'],
  },
  {
    stop: 5,
    text: 'Another cell of the same stage, from the same study. The dark patches in its nucleus are densely packed DNA, and most of them lie along the wall, as in ours. The yellow arrows are the authors’ and point at them. This nucleus measures about 4.5 by 6.5 µm in the slice, ours 8 µm.',
    photo: {
      src: nucleus,
      alt: 'Electron micrograph of a cell whose nucleus is mottled with dark patches, most of them along its wall. Three yellow arrows point at patches.',
      source: 'Transmission Electron Microscopy to Follow Ultrastructural Modifications of Erythroblasts Upon ex vivo Human Erythropoiesis. Frontiers in Physiology 12, 2022, figure 2G',
      ...DUSSOUCHAUD,
      changes: 'Cut out.',
    },
    field: 8.93e-6,
    bar: [2e-6, '2 µm'],
  },
  {
    stop: 6,
    text: 'Chromatin from red blood cells of a chicken, which keep their nucleus. It was spread out in water with very little salt, stained with a heavy metal and photographed in an electron microscope. The chain has opened and shows its beads, the nucleosomes, on their thread of DNA. In our picture the chain is folded into a zigzag, and that fold is made up.',
    photo: {
      src: chromatin,
      alt: 'Electron micrograph: thin threads with small dark beads on them, like strings of pearls, crossing a grey ground.',
      author: 'Chris Woodcock',
      source: 'Cell Image Library, image CIL:709 (file from Wikimedia Commons)',
      link: 'https://www.cellimagelibrary.org/images/709',
      licence: 'Public domain',
      changes: 'Cut out.',
    },
    field: 400e-9,
    bar: [100e-9, '100 nm'],
  },
  {
    stop: 7,
    text: 'Not one nucleosome but the average of many: single frozen human nucleosomes, photographed in an electron microscope, are too faint, so pictures of those that lie the same way are added up. Here they are seen along the line that the DNA is wound around, and the bright ring is the DNA. The atoms of our model were not seen in a microscope. Their places were worked out from how a crystal of nucleosomes scatters X-rays.',
    photo: {
      src: nucleosome,
      alt: 'Blurred bright ring with a mottled middle on a dark ground.',
      author: 'Yoshimasa Takizawa, Hiroki Tanaka, Shinichi Machida, Masako Koyama, Kazumitsu Maehara, Yasuyuki Ohkawa, Paul A. Wade, Matthias Wolf and Hitoshi Kurumizaka',
      source: 'Cryo-EM structure of the nucleosome containing the ALB1 enhancer DNA sequence. Open Biology 8, 2018, figure 3b',
      link: 'https://doi.org/10.1098/rsob.170255',
      ...BY,
      changes: 'Cut out.',
    },
    field: 19.5e-9,
    bar: [5e-9, '5 nm'],
    // Like the photo: along the line that the DNA is wound around.
    from: TARGET_AXIS.clone().negate().toArray(),
  },
  {
    stop: 8,
    text: 'A closed ring of DNA, 251 base pairs long, lying on a flat surface in liquid. The fine tip of an atomic force microscope felt it line by line; brighter means higher. The fine ridges across the strand are the turns of the double helix. The atoms of our model were worked out from how a crystal of the 12 base pairs scatters X-rays.',
    photo: {
      src: helix,
      alt: 'Height map in brown and yellow: a strand bent into a ring, with fine ridges across it.',
      author: 'Alice L. B. Pyne, Agnes Noy, Kavit H. S. Main, Victor Velasco-Berrelleza, Michael M. Piperakis, Lesley A. Mitchenall, Fiorella M. Cugliandolo, Joseph G. Beton, Clare E. M. Stevenson, Bart W. Hoogenboom, Andrew D. Bates, Anthony Maxwell and Sarah A. Harris',
      source: 'Base-pair resolution analysis of the effect of supercoiling on DNA flexibility and major groove recognition by triplex-forming oligonucleotides. Nature Communications 12, 2021, figure 1a',
      link: 'https://doi.org/10.1038/s41467-021-21243-y',
      ...BY,
      changes: 'Cut out.',
    },
    field: 37.9e-9,
    bar: [10e-9, '10 nm'],
  },
  {
    stop: 9,
    text: 'No microscope shows these atoms one by one. Their places were worked out from how a crystal of this piece of DNA scatters X-rays, to within about 0.19 nm. Hydrogen atoms are too light to show up this way. The two hydrogen bonds are known from the distance between the atoms they join: 0.27 and 0.29 nm.',
    field: 0,
    bar: [0, ''],
  },
]
