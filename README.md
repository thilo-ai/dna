# dna

One continuous journey from the human body to the atoms of DNA. The visitor scrolls, and the camera flies from a whole man into his hip bone, through the marrow into a cell that will become a red blood cell, through its nucleus, along the chromatin to one nucleosome, to the double helix, and ends at the atoms of one A–T pair. After that the DNA is in the visitor's hands: turn it, pull its strands apart, and pack it into a nucleus. React, TypeScript, Vite and Three.js, frontend only.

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

`src/scenes/model.ts` has the loose helix and the long thread, `src/play.ts` the mouse, finger and keyboard, and `src/PackCard.tsx` the slider and the numbers. The model uses the canvas, the ruler and the nucleus of the journey.

`src/pack.ts` bends the thread. It is one line of nearly fixed length: straight at first, then wound around the histones from the middle outwards, until it lies exactly as in 1AOI. Up to the beads, the length and the size next to the slider are measured on the model. From there they run on evenly to 205 cm of DNA in a nucleus 8 µm wide. `src/posture.ts` finds the distance at which the model fits between the text and the ruler.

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

## Measured structures

Two files from the [Protein Data Bank](https://www.rcsb.org) are in `data/`, unchanged:

- `1AOI.pdb`, the nucleosome: K. Luger, A. W. Mäder, R. K. Richmond, D. F. Sargent, T. J. Richmond, *Crystal structure of the nucleosome core particle at 2.8 Å resolution*, Nature 389, 251 (1997). [Entry](https://doi.org/10.2210/pdb1AOI/pdb), [paper](https://doi.org/10.1038/38444).
- `1BNA.pdb`, the double helix: H. R. Drew, R. M. Wing, T. Takano, C. Broka, S. Tanaka, K. Itakura, R. E. Dickerson, *Structure of a B-DNA dodecamer: conformation and dynamics*, PNAS 78, 2179 (1981). [Entry](https://doi.org/10.2210/pdb1BNA/pdb), [paper](https://doi.org/10.1073/pnas.78.4.2179).

A small plugin in `vite.config.ts` puts only the atoms of the DNA and the histones into the site. `src/structures.ts` reads them, and `src/dna.ts` builds the chain: nucleosomes from 1AOI, joined by 1BNA. 1BNA has only 12 base pairs, so it is repeated four times between two nucleosomes. The pieces stay exactly as measured. How they are joined is made up: where two of them meet, four base pairs are laid over each other and the helix goes on from there, with a bend of up to 11 degrees that keeps the chain open enough to look into. The journey ends at A5 and T20 of 1BNA, with every atom that is in the file.

## Deploy

Every push to `main` builds the site and copies it to https://dna.demo.thilo-ai.com. The workflow needs three repository secrets: `DEPLOY_JUMP_KEY`, `DEPLOY_KEY` and `DEPLOY_KNOWN_HOSTS`. `DEPLOY_KEY` must be a key limited to this site's folder, because the deploy deletes everything there that is not in the build.

## Credits

Idea and direction: Igor Jeremić ([@ijdigital](https://github.com/ijdigital) on GitHub). Built with [Thilo-AI](https://thilo-ai.com).

The way of drawing is inspired by [Visualize](https://github.com/Aaryan1524/Visualize) by [Aaryan1524](https://github.com/Aaryan1524), MIT license. It is not installed and none of its code is used.

## License

MIT, see [LICENSE](LICENSE).
