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
    what: 'Rim of the hip bone at its thickest point',
    size: '16.9 mm thick',
    title: 'Ebraheim and colleagues, Anterior iliac crest bone graft. Anatomic considerations. Spine 22, 1997',
    link: 'https://doi.org/10.1097/00007632-199704150-00003',
    note: 'Measured at the iliac tubercle, 16.9 ± 2.3 mm, in 40 pelves. The summary on PubMed prints 18.9 mm. That does not fit its own next words, 45% thicker than 3 cm behind the front end of the rim: the paper below quotes 11.7 mm for that place and 16.9 mm for the thickest point from the article. So we keep 16.9.',
  },
  {
    what: 'Rim and blade of the hip bone along their length',
    size: 'rim 8.5 to 16.5 mm thick, blade 4.2 to 15.9 mm; rim 21.9 cm long',
    title: 'Mangla and colleagues, Morphometry of Iliac Bones – A Useful Guide for Harvesting Bone Grafts. Prague Medical Report 126, 2025, table 2',
    link: 'https://doi.org/10.14712/23362936.2025.2',
    note: 'Thickness every 2 cm along the rim, and of the blade 2.5 cm below it, in 85 hip bones of men. At the thickest point in front this table has 15.2 mm; there we use the 16.9 mm from above.',
  },
  {
    what: 'Struts inside the bone',
    size: '0.119 mm thick, 0.51 mm apart',
    title: 'Ostojić et al., Collegium Antropologicum 30, 2006, table 4',
    link: 'https://hrcak.srce.hr/file/11309',
    note: 'Hip bone of seven men aged 41 to 50.',
  },
  {
    what: 'Fat cell in the marrow',
    size: '57 µm',
    title: 'Rozman and colleagues, as quoted by Shah et al., Journal of Nuclear Medicine 44, 2003',
    link: 'https://jnm.snmjournals.org/node/14813',
    note: 'Shah quotes Rozman’s measurements in hip bone samples: about 50 µm in marrow with 15% fat and about 65 µm with 50% fat. We use the middle, which belongs to no particular marrow.',
  },
  {
    what: 'Red blood cell',
    size: '7.81 µm wide, 2 µm thick',
    title: 'BioNumbers 100509 and 100799',
    link: 'https://bionumbers.hms.harvard.edu/bionumber.aspx?id=100509',
    note: 'The shape of its dimple is the formula of Evans and Fung (Microvascular Research 4, 1972), scaled to these two sizes. We could not open that paper and took the formula as later papers quote it.',
  },
  {
    what: 'Island of young red cells',
    size: '5 to 30 young cells around one macrophage',
    title: 'de Back et al., Of macrophages and red blood cells; a complex love story. Frontiers in Physiology 5, 2014',
    link: 'https://doi.org/10.3389/fphys.2014.00009',
    note: 'The macrophage hands iron to the young cells and eats the nuclei they push out. Ours has 13 young cells around it; its size and shape are drawn by eye. This is the textbook picture, first described in 1958. A study of 2026 found that in human marrow the young red cells cluster without a macrophage in the middle: Han et al., Nature Genetics (doi.org/10.1038/s41588-026-02671-2).',
  },
  {
    what: 'Erythroblast and its nucleus',
    size: 'cell 13.5 µm, nucleus 8 µm wide',
    title: 'Wintrobe’s Clinical Hematology, 12th edition, chapter 6, Erythropoiesis',
    link: 'https://openlibrary.org/isbn/9780781765077',
    note: 'For the polychromatophilic (also called polychromatic) erythroblast it gives 12 to 15 µm for the cell and 7 to 9 µm for the nucleus, seen in stained cells spread on glass under a light microscope. We use the middle of both. We could not open the book to check this; the online cell atlas of HORIBA gives 10 to 15 µm for the cell.',
  },
  {
    what: 'DNA in one cell',
    size: '205 cm, an estimate',
    title: 'Piovesan et al., On the length, weight and GC content of the human genome. BMC Research Notes, 2019',
    link: 'https://doi.org/10.1186/s13104-019-4137-z',
    note: 'Not measured in a cell but worked out from the reference sequence: all 46 chromosomes of one man’s cell, laid end to end, 205.00 ± 1.97 cm. It holds for a cell before it copies its DNA; just before it divides, a cell holds twice as much.',
  },
  {
    what: 'Chromatin chain in cells',
    size: '5 to 24 nm thick',
    title: 'Ou et al., ChromEMT. Science 357, 2017',
    link: 'https://doi.org/10.1126/science.aag0025',
    note: 'An irregular chain, seen in human cells with an electron microscope. Our zigzag is not from here: it is one regular shape that we made up, 34 nm wide. In the view of the nucleus the threads are 10 to 24 nm thick.',
  },
  {
    what: 'Nucleosome',
    size: '146 base pairs and eight histones; about 11 nm wide',
    title: 'Protein Data Bank, entry 1AOI',
    link: 'https://doi.org/10.2210/pdb1AOI/pdb',
    note: 'Measured with X-rays at 0.28 nm resolution by K. Luger, A. W. Mäder, R. K. Richmond, D. F. Sargent and T. J. Richmond: Crystal structure of the nucleosome core particle at 2.8 Å resolution. Nature 389, 1997 (doi.org/10.1038/38444). The paper counts 1.65 turns of DNA around the histones. Counted in the file from the first base pair to the last, the DNA goes around 1.8 times, so we say not quite two turns. We measured the width in the file too: 11.3 nm across the outermost atoms of the DNA. The middle line of its coil has a radius of 4.12 nm.',
  },
  {
    what: 'Double helix and the A–T pair',
    size: '12 base pairs, 0.33 nm from one to the next, about 10 per turn',
    title: 'Protein Data Bank, entry 1BNA',
    link: 'https://doi.org/10.2210/pdb1BNA/pdb',
    note: 'Measured with X-rays at 0.19 nm resolution by H. R. Drew, R. M. Wing, T. Takano, C. Broka, S. Tanaka, K. Itakura and R. E. Dickerson: Structure of a B-DNA dodecamer: conformation and dynamics. PNAS 78, 1981 (doi.org/10.1073/pnas.78.4.2179). The pair at the end is A5 and T20. Over the whole piece we count 10.0 base pairs per turn; the paper gives 9.8 for its undisturbed middle. In the crystal the piece is bent by 19 degrees, and every copy in our pictures carries that bend.',
  },
  {
    what: 'DNA between two nucleosomes',
    size: 'about 48 base pairs',
    title: 'Valouev et al., Determinants of nucleosome organization in primary human cells. Nature 474, 2011',
    link: 'https://doi.org/10.1038/nature10002',
    note: 'It reports 46 base pairs in one kind of human white blood cell and 56 in another. No value for this cell was found. Our pictures have exactly 48, because four copies of 1BNA in a row give 48.',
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
    simplified: 'He has average measures; his shape between them and his simple face are drawn by eye. His head, shoulders and hips come out 4 to 5% wider than the mean, and his chest is flatter. In the opening, the layers of skin, fat and muscle are drawn by eye, and so are the bones: twelve pairs of ribs, the breastbone and 24 vertebrae. The seven vertebrae of the neck and the top of the chest stay under the skin. No organs are drawn.',
  },
  {
    title: 'His hip bone',
    size: 'rim up to 16.9 mm thick',
    text: 'Bones are not solid. The hip bone is one of the places where an adult makes blood.',
    simplified: 'The upper rim has measured width, height and length, and a measured thickness every 2 cm along it. The broad blade below it has measured thickness only near the rim. The curve of the rim, the outline of the blade and the other bones are drawn by eye.',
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
    text: 'Fat cells, young blood cells and finished red blood cells, the small red discs. In the middle, young red cells crowd around a large pale green cell, a macrophage. It feeds them iron.',
    simplified: 'Real marrow is packed tight, and most of its finished red cells are inside blood vessels, which are not drawn. Here it is opened like a funnel, with loose cells in front. All young blood cells have the size of the one we fly to, the very large cells that make platelets are left out, and the colours are made up. The macrophage in the middle of its island is the textbook picture, drawn by eye and opened towards the camera; a study of 2026 did not find one in the islands of human marrow.',
  },
  {
    title: 'Erythroblast',
    size: '13.5 µm wide',
    text: 'This young cell will become a red blood cell. A mature red blood cell has no nucleus: the cell pushes it out on the way, and the macrophage beside it eats it.',
    simplified: 'It is a perfect ball with a corner cut out, and it holds only mitochondria (green) and small grains besides the nucleus. The grains only stand for the many smaller parts of a real cell. Their number, size and places, and where the nucleus sits, are drawn by eye. Its width is the one seen in cells spread flat on glass; a thin slice through such a cell is smaller.',
  },
  {
    title: 'Its nucleus',
    size: '8 µm wide',
    text: 'About 2.05 metres of DNA are folded up in here, in 46 pieces. That is a published estimate for all 46 chromosomes of one man’s cell, before the cell copies its DNA.',
    simplified: 'Only a small part of the DNA is drawn as threads. Where it is dense it is drawn as solid patches, most of them along the wall; their shapes are made up. The wall is cut open and drawn too thick, and its pores are left out.',
  },
  {
    title: 'Along the chromatin',
    size: 'beads 11 nm, zigzag 34 nm wide',
    text: 'Each thread is a chain of beads: DNA wrapped around proteins, again and again.',
    simplified: 'Every bead is the same measured nucleosome, 1AOI, and the DNA between them is the measured helix 1BNA, repeated. How they are joined is made up: the zigzag is one possible regular shape. In cells, electron microscopes show an irregular chain, 5 to 24 nm thick. Far threads are plain tubes.',
  },
  {
    title: 'One nucleosome',
    size: 'about 11 nm wide',
    text: '146 base pairs of DNA run not quite two turns around eight proteins, the histones. This is a measured one: entry 1AOI of the Protein Data Bank, by Luger and colleagues, 1997.',
    simplified: 'The histones are soft skins around their measured atoms, the strands are tubes through the phosphorus atoms, and the bases are plates. The faint sleeve around the DNA is only there to make its path, not quite two turns, easy to follow. The parts of the histones’ loose ends that the X-rays did not show are missing, and so is the linker histone.',
  },
  {
    title: 'The double helix',
    size: '2 nm wide',
    text: 'Two strands, and between them the base pairs, one every 0.33 nm. The yellow dashes are the hydrogen bonds that hold a pair together: two between A and T (green and red), three between G and C (gold and blue). Every small ball is a measured atom: entry 1BNA of the Protein Data Bank, by Drew, Dickerson and colleagues, 1981.',
    simplified: 'Between two nucleosomes there are about 48 base pairs. The measured piece has only 12, so it is repeated: four copies in a row. The joints between them are made up. They bend by up to 11 degrees, and one phosphate per strand is missing at each; a thin line bridges the gap. The hydrogen atoms are not in the file, so each hydrogen bond is drawn between the two atoms it joins.',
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
    { name: 'Beads on a string', text: 'The thread winds around proteins, the histones. Bent the way we bent it here, that makes it about four times shorter.' },
    { name: 'Full nucleus', text: 'All the DNA of one man’s cell before it is copied: 46 pieces, 2.05 metres by a published estimate, folded into a ball far too small to see.' },
  ],
  /** Always shown next to the slider. */
  note: 'The shortening holds only for the way we bent the thread.',
  simplified: 'How the thread bends between the beads is made up, so the shortening holds only for this way of bending it: about four times here, about eight times in the zigzag of the journey. Between the beads and the nucleus the numbers only run on evenly.',
}

export const ALSO_SIMPLIFIED = [
  'The ruler is right for things at the depth of the middle of the picture. Nearer things look larger, farther things smaller.',
  'The body, the hip bone, the marrow, the cell and the nucleus are cut open to show what is inside. A thin film marks some of what was cut away. The parts fade as the camera comes close.',
  'The nucleosome and the double helix were measured in crystals, not in a living cell. The histones in 1AOI are those of a frog, and the DNA in both was made in the laboratory.',
  'In the model at the end, the helix is 1BNA again and again in a row, three copies at the start, and the beads are 1AOI, wound as measured. How the strands part and how the thread winds up is made up; in a cell, other proteins do that work. While the slider moves, more and more thread comes into the picture. Once it is longer than about 250 base pairs (about 150 on a phone), the helix is drawn as a plain tube.',
  'Nothing moves by itself. Colours are chosen to tell things apart.',
  'The sizes are averages from different people and cells, not from one man.',
  'Parts of the body without a source, such as the shape of the face, are drawn by eye.',
]
