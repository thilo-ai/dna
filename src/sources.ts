export interface Source {
  what: string
  size: string
  title: string
  link: string
  note?: string
}

export const SOURCES: Source[] = [
  {
    what: 'The man',
    size: '1.756 m tall; hips 34.6 cm, chest 28.9 cm, head 15.4 cm wide; and about 30 more',
    title: 'ANSUR II, 2012 Anthropometric Survey of U.S. Army Personnel, NATICK/TR-15/007',
    link: 'https://www.openlab.psu.edu/ansur2/',
    note: 'Means of the 4,082 men in the public data file. The height and width of the hip bone’s rim are from here too.',
  },
  {
    what: 'Rim of the hip bone',
    size: '16.9 mm thick',
    title: 'Anterior iliac crest bone graft. Anatomic considerations. Spine, 1997',
    link: 'https://doi.org/10.1097/00007632-199704150-00003',
    note: 'Measured at the thickest point, 16.9 ± 2.3 mm, in 40 pelves.',
  },
  {
    what: 'Struts inside the bone',
    size: '0.119 mm thick, 0.51 mm apart',
    title: 'Ostojić et al., Collegium Antropologicum 30, 2006, table 4',
    link: 'https://hrcak.srce.hr/file/11309',
    note: 'Hip bone of men aged 41 to 50.',
  },
  {
    what: 'Fat cell in the marrow',
    size: '57 µm',
    title: 'Shah et al., Journal of Nuclear Medicine 44, 2003',
    link: 'https://jnm.snmjournals.org/node/14813',
    note: 'It reports means of about 50 to 65 µm in hip bone samples, more in fattier marrow. We use the middle.',
  },
  {
    what: 'Red blood cell',
    size: '7.81 µm wide, 2 µm thick',
    title: 'BioNumbers 100509 and 100799',
    link: 'https://bionumbers.hms.harvard.edu/bionumber.aspx?id=100509',
  },
  {
    what: 'Erythroblast and its nucleus',
    size: 'cell 13.5 µm, nucleus 8 µm wide',
    title: 'Wintrobe’s Clinical Hematology, 12th edition, chapter 6, Erythropoiesis',
    link: 'https://openlibrary.org/isbn/9780781765077',
    note: 'For the polychromatophilic (also called polychromatic) erythroblast it gives 12 to 15 µm for the cell and 7 to 9 µm for the nucleus, seen in stained cells under a light microscope. We use the middle of both.',
  },
  {
    what: 'DNA in one cell',
    size: '205 cm',
    title: 'Piovesan et al., On the length, weight and GC content of the human genome. BMC Research Notes, 2019',
    link: 'https://doi.org/10.1186/s13104-019-4137-z',
    note: 'For a man.',
  },
  {
    what: 'Chromatin chain',
    size: '5 to 24 nm',
    title: 'Ou et al., ChromEMT. Science 357, 2017',
    link: 'https://doi.org/10.1126/science.aag0025',
    note: 'In the view of the nucleus the threads are 10 to 24 nm thick.',
  },
  {
    what: 'Nucleosome',
    size: '146 base pairs and eight histones; about 10.3 nm wide',
    title: 'Protein Data Bank, entry 1AOI',
    link: 'https://doi.org/10.2210/pdb1AOI/pdb',
    note: 'Measured with X-rays at 0.28 nm resolution by K. Luger, A. W. Mäder, R. K. Richmond, D. F. Sargent and T. J. Richmond: Crystal structure of the nucleosome core particle at 2.8 Å resolution. Nature 389, 1997 (doi.org/10.1038/38444). The 1.65 turns are from this paper. We measured the width in the file: the coil has a radius of 4.12 nm, and the DNA is 2.04 nm thick.',
  },
  {
    what: 'Double helix and the A–T pair',
    size: '12 base pairs, 0.33 nm from one to the next, 10 per turn',
    title: 'Protein Data Bank, entry 1BNA',
    link: 'https://doi.org/10.2210/pdb1BNA/pdb',
    note: 'Measured with X-rays at 0.19 nm resolution by H. R. Drew, R. M. Wing, T. Takano, C. Broka, S. Tanaka, K. Itakura and R. E. Dickerson: Structure of a B-DNA dodecamer: conformation and dynamics. PNAS 78, 1981 (doi.org/10.1073/pnas.78.4.2179). The pair at the end is A5 and T20.',
  },
  {
    what: 'DNA between two nucleosomes',
    size: '48 base pairs: 1BNA four times in a row',
    title: 'Valouev et al., Determinants of nucleosome organization in primary human cells. Nature 474, 2011',
    link: 'https://doi.org/10.1038/nature10002',
    note: 'It reports 46 base pairs in one kind of human white blood cell and 56 in another. No value for this cell was found. Four copies of 1BNA give 48.',
  },
  {
    what: 'Width of the double helix',
    size: '2.04 nm',
    title: 'BioNumbers 105243',
    link: 'https://bionumbers.hms.harvard.edu/bionumber.aspx?id=105243',
    note: 'Only used where the DNA is drawn as a plain tube.',
  },
  {
    what: 'Size of the atoms',
    size: 'radius C 0.170, N 0.155, O 0.152, P 0.180 nm',
    title: 'PubChem periodic table, van der Waals radii',
    link: 'https://pubchem.ncbi.nlm.nih.gov/periodic-table/',
    note: 'The balls are drawn at 32% of this, so that the bonds can be seen.',
  },
]

export interface Stop {
  title: string
  size: string
  text: string
  /** The text for visitors who have asked their device for less motion. */
  calm?: string
  simplified: string
}

export const STOPS: Stop[] = [
  {
    title: 'A man',
    size: '1.76 m tall',
    text: 'Scroll, and the camera flies into him, down to the atoms of his DNA.',
    calm: 'Scroll through ten still pictures, from him down to the atoms of his DNA.',
    simplified: 'He has average measures; his shape between them and his simple face are drawn by eye, and his chest is flatter than the mean. In the opening, the layers of skin, fat and muscle and the bones are drawn by eye. No organs are drawn.',
  },
  {
    title: 'His hip bone',
    size: 'rim 16.9 mm thick',
    text: 'Bones are not solid. The hip bone is one of the places where an adult makes blood.',
    simplified: 'Only the upper rim has measured width, height and thickness. Its curve and the other bones are drawn by eye.',
  },
  {
    title: 'Inside the bone',
    size: 'struts 0.12 mm thick',
    text: 'A sponge of thin struts. The gaps between them, half a millimetre wide, are full of marrow.',
    simplified: 'The struts are drawn about one and a half times as thick as measured, and thicker still where they meet, so that the sponge reads as one piece. In real bone many are plates. We left out the ones in the way of the camera, and drew marrow only in the gap we fly into.',
  },
  {
    title: 'The bone marrow',
    size: 'pale fat cells 57 µm',
    text: 'Fat cells, young blood cells and finished red blood cells, the small red discs.',
    simplified: 'Real marrow is packed tight and has blood vessels. Here it is opened like a funnel, with loose cells in front. All young blood cells have the size of the one we fly to, and the colours are made up.',
  },
  {
    title: 'Erythroblast',
    size: '13.5 µm wide',
    text: 'This young cell will become a red blood cell. A mature red blood cell has no nucleus: the cell pushes it out on the way.',
    simplified: 'It is a perfect ball with a corner cut out, and it holds only mitochondria (green) and small grains besides the nucleus. Their number, size and places, and where the nucleus sits, are drawn by eye.',
  },
  {
    title: 'Its nucleus',
    size: '8 µm wide',
    text: 'About two metres of DNA are folded up in here, in 46 pieces.',
    simplified: 'Only a small part of the DNA is drawn as threads. Where it is dense it is drawn as solid patches, most of them along the wall; their shapes are made up. The wall is cut open and drawn too thick, and its pores are left out.',
  },
  {
    title: 'Along the chromatin',
    size: 'chain 5 to 24 nm thick',
    text: 'Each thread is a chain of beads: DNA wrapped around proteins, again and again.',
    simplified: 'Every bead is the same measured nucleosome, 1AOI, and the DNA between them is the measured helix 1BNA, repeated. How they are joined is made up: the zigzag is one possible shape, about 30 nm wide here. Real chains are irregular. Far threads are plain tubes.',
  },
  {
    title: 'One nucleosome',
    size: '10.3 nm wide',
    text: '146 base pairs of DNA run 1.65 times around eight proteins, the histones. This is a measured one: entry 1AOI of the Protein Data Bank, by Luger and colleagues, 1997.',
    simplified: 'The histones are soft skins around their measured atoms, the strands are tubes through the phosphorus atoms, and the bases are plates. The faint sleeve around the DNA is only there to make its two turns easy to follow. The parts of the histones’ loose ends that the X-rays did not show are missing, and so is the linker histone.',
  },
  {
    title: 'The double helix',
    size: '2 nm wide',
    text: 'Two strands, and between them the base pairs, one every 0.33 nm. Every small ball is a measured atom: entry 1BNA of the Protein Data Bank, by Drew, Dickerson and colleagues, 1981.',
    simplified: 'The measured piece has only 12 base pairs, too few for this picture. So it is repeated: four copies in a row, 48 base pairs. The joints between them are made up. They bend by up to 11 degrees, and one phosphate per strand is missing at each; a thin line bridges the gap.',
  },
  {
    title: 'One A–T pair',
    size: '1.04 nm from sugar to sugar',
    text: 'Adenine and thymine, held together by two hydrogen bonds, in yellow. All 41 atoms are where 1BNA has them, with the sugar and the phosphate of each strand. Grey is carbon, blue nitrogen, red oxygen, orange phosphorus.',
    simplified: 'The balls are smaller than the atoms, so the bonds show. Hydrogen atoms are left out, because this measurement does not show them. Real atoms never hold still.',
  },
]

/** The model that the visitor plays with after the journey. */
export const PLAY = {
  title: 'Now it is in your hands',
  stages: [
    { name: 'Loose thread', text: 'Drag the helix to turn it. Pull the two round handles to part its strands. Then pack it with the slider.' },
    { name: 'Beads on a string', text: 'The thread winds around proteins, the histones. That alone makes it more than four times shorter.' },
    { name: 'Full nucleus', text: 'All the DNA of one cell, about two metres in 46 pieces, folded into a ball far too small to see.' },
  ],
  simplified: 'How the thread bends between the beads is made up. Between the beads and the nucleus the numbers only run on evenly.',
}

export const ALSO_SIMPLIFIED = [
  'The ruler is right for things at the depth of the middle of the picture. Nearer things look larger, farther things smaller.',
  'The body, the hip bone, the marrow, the cell and the nucleus are cut open to show what is inside. A thin film marks some of what was cut away. The parts fade as the camera comes close.',
  'The nucleosome and the double helix were measured in crystals, not in a living cell. The histones in 1AOI are those of a frog, and the DNA in both was made in the laboratory.',
  'In the model at the end, the loose helix is 1BNA three times in a row, and the beads are 1AOI, wound as measured. How the strands part and how the thread winds up is made up; in a cell, other proteins do that work. While the slider moves, more and more thread comes into the picture.',
  'Nothing moves by itself. Colours are chosen to tell things apart.',
  'The sizes are averages from different people and cells, not from one man.',
  'Parts of the body without a source, such as the shape of the face, are drawn by eye.',
]
