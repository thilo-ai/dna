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
    what: 'DNA between two nucleosomes',
    size: '50 base pairs, 17 nm',
    title: 'Valouev et al., Determinants of nucleosome organization in primary human cells. Nature 474, 2011',
    link: 'https://doi.org/10.1038/nature10002',
    note: 'It reports 46 base pairs in one kind of human white blood cell and 56 in another. No value for this cell was found, so we use one in between.',
  },
  {
    what: 'Nucleosome',
    size: '147 base pairs in 1.65 turns; 10.3 nm wide',
    title: 'Protein Data Bank 1KX5, and Luger et al., Nature 389, 1997',
    link: 'https://doi.org/10.2210/pdb1KX5/pdb',
    note: 'We measured the coil in the deposited structure: radius 4.14 nm, 2.62 nm from turn to turn. The number of turns is from Luger et al. (doi.org/10.1038/38444).',
  },
  {
    what: 'Double helix',
    size: '2.04 nm wide, 0.34 nm per base pair',
    title: 'BioNumbers 105243 and 100667',
    link: 'https://bionumbers.hms.harvard.edu/bionumber.aspx?id=105243',
  },
  {
    what: 'Twist of the helix',
    size: '10.4 base pairs per turn',
    title: 'Wang, Helical repeat of DNA in solution. PNAS 76, 1979',
    link: 'https://doi.org/10.1073/pnas.76.1.200',
  },
  {
    what: 'Atoms of the A–T pair',
    size: '1.07 nm between the two sugar carbons',
    title: 'Olson et al., A standard reference frame for the description of nucleic acid base-pair geometry. Journal of Molecular Biology 313, 2001',
    link: 'https://doi.org/10.1006/jmbi.2001.4987',
    note: 'We compared these positions with the 87 A–T pairs in 1KX5: each base fits to about 0.002 nm.',
  },
  {
    what: 'Size of the atoms',
    size: 'radius H 0.120, C 0.170, N 0.155, O 0.152 nm',
    title: 'PubChem periodic table, van der Waals radii',
    link: 'https://pubchem.ncbi.nlm.nih.gov/periodic-table/',
    note: 'The balls are drawn at 27% of this, so that the bonds can be seen.',
  },
]

export interface Stop {
  title: string
  size: string
  text: string
  simplified: string
}

export const STOPS: Stop[] = [
  {
    title: 'A man',
    size: '1.76 m tall',
    text: 'Scroll, and the camera flies into him, down to the atoms of his DNA.',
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
    simplified: 'The zigzag is one possible shape, about 30 nm wide here. Real chains are irregular. Far threads are plain tubes.',
  },
  {
    title: 'One nucleosome',
    size: '10.3 nm wide',
    text: '147 base pairs of DNA run 1.65 times around eight proteins, the histones.',
    simplified: 'Each histone is one ball. Their loose ends and the linker histone are left out.',
  },
  {
    title: 'The double helix',
    size: '2 nm wide',
    text: 'Two strands, and between them the base pairs, one every 0.34 nm.',
    simplified: 'Strands are tubes, bases are boxes, and the order of the bases is made up. The bend is perfectly even.',
  },
  {
    title: 'One A–T pair',
    size: '1.07 nm from sugar to sugar',
    text: 'Adenine and thymine, held together by two hydrogen bonds, in yellow. Grey is carbon, blue nitrogen, red oxygen, white hydrogen.',
    simplified: 'The balls are smaller than the atoms, so the bonds show. Of each sugar only the first carbon is drawn. Real atoms never hold still.',
  },
]

export const ALSO_SIMPLIFIED = [
  'The ruler is right for things at the depth of the middle of the picture. Nearer things look larger, farther things smaller.',
  'The body, the hip bone, the marrow, the cell and the nucleus are cut open to show what is inside. A thin film marks some of what was cut away. The parts fade as the camera comes close.',
  'Everything stands still. Colours are chosen to tell things apart.',
  'The sizes are averages from different people and cells, not from one man.',
  'Parts of the body without a source, such as the shape of the face, are drawn by eye.',
]
