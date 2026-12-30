# dna

One continuous journey from the human body to the atoms of DNA. The visitor scrolls, and the camera flies from a whole man into his hip bone, through the marrow into a cell that will become a red blood cell, through its nucleus, along the chromatin to one nucleosome, to the double helix, and ends at the atoms of one A–T pair. After that the DNA is in the visitor's hands: turn it, pull its strands apart, and pack it into a nucleus. Below the journey, "Under the microscope" puts a real picture next to ours for every stop that has one. React, TypeScript, Vite and Three.js, frontend only.

```bash
npm install
npm run dev      # local dev server
npm run build    # type-check and build to dist/
npm run check    # measure the built scenes and test the ruler against a real camera
```

## How it works

`src/path.ts` has the camera path: ten stops, and one smooth curve through them. Every scene in `src/scenes/` has its own unit (metres, millimetres, micrometres, nanometres, ångströms), and all of them are built around the same point, the A–T pair where the journey ends. `src/journey.ts` draws all scenes that are large enough to see with the same camera. The small ones are already in their place inside the large ones, so no scene is swapped for another and there is no cut. Walls that the camera has to pass fade as it comes close.

At the last four stops, from the chromatin to the A–T pair, the camera waits while the text is there and only sways a little. `src/frame.ts` finds the distance at which the whole subject fits into the part of the screen that the text and the ruler leave free. The texts fade while they come and go, and the camera travels in between.

The DNA of the chain is one unbroken plain tube. On the way to the nucleosome the detailed DNA comes up under it, and then the tube dissolves everywhere at once, by the distance of the camera. The same happens again where the strands and bases turn into single atoms.

The ruler (`src/ruler.ts`) is calculated from the same camera in every frame. It is right for things at the depth of the middle of the picture. `npm run check` puts points at the marks of the ruler and compares them with where the camera shows them, along the whole path.

## The model at the end

`src/scenes/model.ts` has the helix and the long thread, `src/play.ts` the mouse, finger and keyboard, and `src/PackCard.tsx` the slider and the numbers. The model uses the canvas, the ruler and the nucleus of the journey.

The helix is 1BNA again and again in a row. Three copies are in the picture at the start, and more come in from both ends as the slider moves, each base pair placed on the bending thread. So the helix stays a helix while it grows and winds around the first histones. Only when it is longer than 252 base pairs (156 on a phone) does a plain tube take its place.

`src/pack.ts` bends the thread. It is one line of nearly fixed length: straight at first, then wound around the histones from the middle outwards, until it lies exactly as in 1AOI. Up to the beads, the length and the size next to the slider are measured on the model. The shortening they show, about 4.4 times, holds only for this way of bending the thread; the zigzag of the journey packs the same DNA 8.3 times. From there the numbers run on evenly to 205 cm of DNA in a nucleus 8 µm wide. The 205 cm are a published estimate for the 46 chromosomes of one man's cell before it copies its DNA. `src/posture.ts` finds the distance at which the model fits between the text and the ruler.

## Under the microscope

Below the journey, `src/Microscope.tsx` shows a real picture next to ours for eight of the ten stops, both at the same scale, with the author, the source and the licence. For the man and for the A–T pair no photo is possible, so the text says how they were measured. The entries are in `src/microscope.ts`.

Our picture is not a stored image. `still()` in `src/journey.ts` draws the journey once more, as wide in metres as the photo, into a corner of the same canvas and copies it from there. This happens once per picture, when the visitor comes near the section, one picture at a time.

The photos are in `src/microscope/`. Only public domain, CC0 and CC BY were allowed. Each is cut out of the published figure, and the large ones are made smaller; nothing is retouched, so marks of the authors stay in. The scale of each was measured on its scale bar, or taken from the source where it gives the size of a pixel.

| File | Cut out of | Scale used | Licence |
|---|---|---|---|
| `hipbone.jpg` | X-ray of a pelvis, case MSB-03406 of the [Cancer Moonshot Biobank – Multiple Myeloma Collection](https://doi.org/10.7937/szkb-sw39), The Cancer Imaging Archive; converted from the DICOM file with its own brightness window; pixels 273–1527 by 109–1363 | 0.144 mm per pixel on the plate, from the file. The shadow is a tenth to a fifth larger than the bone: our estimate from the distance of the tube (1.245 m in the file) and the place of the bone above the plate, not a number from the file. | CC BY 4.0 |
| `sponge.jpg` | Goff et al., [Bone 152, 2021](https://doi.org/10.1016/j.bone.2021.116094), figure 1D; pixels 1109–1501 by 5–397 | 96 pixels per mm, from the 1 mm bar of the figure | CC BY 4.0 |
| `marrow.jpg` | Marinelli Busilacchi, Morsia and Poloni, [Cells 13, 2024](https://doi.org/10.3390/cells13090724), figure 1; pixels 1030–2224 by 12–1206 | 81.5 pixels per 20 µm bar | CC BY 4.0 |
| `erythroblast.jpg` | Dussouchaud et al., [Frontiers in Physiology 12, 2022](https://doi.org/10.3389/fphys.2021.791691), figure 4A, panel PolyE; pixels 2090–3063 by 79–1109 | 102 pixels per 1 µm bar | CC BY 4.0 |
| `nucleus.jpg` | The same article, figure 2G, panel PolyE; pixels 1801–2404 by 4230–4833 | 67.5 pixels per 1 µm bar | CC BY 4.0 |
| `chromatin.jpg` | Chris Woodcock, [Cell Image Library CIL:709](https://www.cellimagelibrary.org/images/709), in the copy on [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Chromatin_nucleofilaments.png); pixels 700–1248 by 760–1308 | 0.73 nm per pixel, as the library states | Public domain |
| `nucleosome.jpg` | Takizawa et al., [Open Biology 8, 2018](https://doi.org/10.1098/rsob.170255), figure 3b, first average | The box is 19.6 nm wide, as the caption states | CC BY 4.0 |
| `helix.jpg` | Pyne et al., [Nature Communications 12, 2021](https://doi.org/10.1038/s41467-021-21243-y), figure 1a; pixels 115–585 by 0–470 | 124 pixels per 10 nm bar | CC BY 4.0 |

## Phones and reduced motion

`src/phone.ts` decides what counts as a phone: a device that is used with a finger. It gets fewer cells, coarser shapes and materials without shine. On tall screens every picture is placed between the ruler and the text.

With `prefers-reduced-motion` there is no flight. Each stop is a still picture that fades into the next one, and the model moves only while the visitor moves it.

## Look

`src/look.ts` has everything about the way of drawing: matte surfaces, thin edges, see-through layers, cuts and the soft light behind the picture. Edges and cuts are calculated in the shader, so a line has the same width at every scale. A cut is a distance written in GLSL; what lies below zero is not drawn. Far things melt into the light behind them.

The man is one surface: `src/scenes/figure.ts` describes soft parts that melt into each other, and `measure` and `surface` in `src/scenes/kit.ts` turn that into triangles. The many cells far away in the marrow are flat squares on which the shader draws a round ball, so their outlines are smooth and they cost almost nothing.

To keep scrolling smooth, scenes are built in slices of a few milliseconds and sent to the graphics chip before they are needed. Phones get simpler shapes, and if the pictures still come too slowly, the site draws with fewer pixels.

## Sizes

All sizes are in `src/sizes.ts`, in metres. The sources are in `src/sources.ts` and on the site under "Sizes and sources" (`/#sources`), together with what is simplified.

Everything down to the nucleus is built in code from these sizes. The nucleosome, the double helix and the A–T pair are built from measured atom positions.

The skeleton in `src/scenes/body.ts` has twelve pairs of ribs, the breastbone and 24 vertebrae, all drawn by eye. The rim of the hip bone follows two tables in `src/sizes.ts`: its thickness every 2 cm along its length, and the thickness of the blade 2.5 cm below it. The blade hangs from the rim as a thick plate; its outline is drawn by eye.

`npm run check` also measures what the texts say about the DNA: the nucleosome is 11.3 nm wide across its outermost atoms, its DNA goes around 1.8 times ("not quite two turns"), and the zigzag of the chain is 33.9 nm wide.

## Measured structures

Two files from the [Protein Data Bank](https://www.rcsb.org) are in `data/`, unchanged:

- `1AOI.pdb`, the nucleosome: K. Luger, A. W. Mäder, R. K. Richmond, D. F. Sargent, T. J. Richmond, *Crystal structure of the nucleosome core particle at 2.8 Å resolution*, Nature 389, 251 (1997). [Entry](https://doi.org/10.2210/pdb1AOI/pdb), [paper](https://doi.org/10.1038/38444).
- `1BNA.pdb`, the double helix: H. R. Drew, R. M. Wing, T. Takano, C. Broka, S. Tanaka, K. Itakura, R. E. Dickerson, *Structure of a B-DNA dodecamer: conformation and dynamics*, PNAS 78, 2179 (1981). [Entry](https://doi.org/10.2210/pdb1BNA/pdb), [paper](https://doi.org/10.1073/pnas.78.4.2179).

A small plugin in `vite.config.ts` puts only the atoms of the DNA and the histones into the site. `src/structures.ts` reads them, and `src/dna.ts` builds the chain: nucleosomes from 1AOI, joined by 1BNA. 1BNA has only 12 base pairs, so it is repeated four times between two nucleosomes. The pieces stay exactly as measured. How they are joined is made up: where two of them meet, four base pairs are laid over each other and the helix goes on from there, with a bend of up to 11 degrees that keeps the chain open enough to look into. The journey ends at A5 and T20 of 1BNA, with every atom that is in the file. At the double helix, the hydrogen bonds of all 48 base pairs are drawn as yellow dashes between the atoms they join: two between A and T, three between G and C. The hydrogen atoms themselves are not in the files.

## Deploy

Every push to `main` builds the site and copies it to https://dna.demo.thilo-ai.com. The workflow needs three repository secrets: `DEPLOY_JUMP_KEY`, `DEPLOY_KEY` and `DEPLOY_KNOWN_HOSTS`. `DEPLOY_KEY` must be a key limited to this site's folder, because the deploy deletes everything there that is not in the build.

## Credits

Idea and direction: Igor Jeremić ([@ijdigital](https://github.com/ijdigital) on GitHub). Built with [Thilo-AI](https://thilo-ai.com).

The way of drawing is inspired by [Visualize](https://github.com/Aaryan1524/Visualize) by [Aaryan1524](https://github.com/Aaryan1524), MIT license. It is not installed and none of its code is used.

## License

MIT for the code, see [LICENSE](LICENSE). The photos in `src/microscope/` keep their own licences, listed under "Under the microscope".
