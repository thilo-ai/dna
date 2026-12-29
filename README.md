# dna

One continuous journey from the human body to the atoms of DNA. The visitor scrolls, and the camera flies from a whole man into his hip bone, through the marrow into a cell that will become a red blood cell, through its nucleus, along the chromatin to one nucleosome, to the double helix, and ends at the atoms of one A–T pair. React, TypeScript, Vite and Three.js, frontend only.

```bash
npm install
npm run dev      # local dev server
npm run build    # type-check and build to dist/
npm run check    # measure the built scenes and test the ruler against a real camera
```

## How it works

`src/path.ts` has the camera path: ten stops, and one smooth curve through them. Every scene in `src/scenes/` has its own unit (metres, millimetres, micrometres, nanometres, ångströms), and all of them are built around the same point, the A–T pair where the journey ends. `src/journey.ts` draws all scenes that are large enough to see with the same camera. The small ones are already in their place inside the large ones, so no scene is swapped for another and there is no cut. Walls that the camera has to pass fade as it comes close.

The ruler (`src/ruler.ts`) is calculated from the same camera in every frame. It is right for things at the depth of the middle of the picture. `npm run check` puts points at the marks of the ruler and compares them with where the camera shows them, along the whole path.

## Look

`src/look.ts` has everything about the way of drawing: matte surfaces, thin edges, see-through layers, cuts and the soft light behind the picture. Edges and cuts are calculated in the shader, so a line has the same width at every scale. A cut is a distance written in GLSL; what lies below zero is not drawn. Far things melt into the light behind them.

The man is one surface: `src/scenes/figure.ts` describes soft parts that melt into each other, and `measure` and `surface` in `src/scenes/kit.ts` turn that into triangles. The many cells far away in the marrow are flat squares on which the shader draws a round ball, so their outlines are smooth and they cost almost nothing.

To keep scrolling smooth, scenes are built in slices of a few milliseconds and sent to the graphics chip before they are needed. Phones get simpler shapes, and if the pictures still come too slowly, the site draws with fewer pixels.

## Sizes

All sizes are in `src/sizes.ts`, in metres. The sources are in `src/sources.ts` and on the site under "Sizes and sources" (`/#sources`), together with what is simplified.

No models or structure files are used: every shape is built in code. The positions of the atoms are typed in from a published table.

## Deploy

Every push to `main` builds the site and copies it to https://dna.demo.thilo-ai.com. The workflow needs three repository secrets: `DEPLOY_JUMP_KEY`, `DEPLOY_KEY` and `DEPLOY_KNOWN_HOSTS`. `DEPLOY_KEY` must be a key limited to this site's folder, because the deploy deletes everything there that is not in the build.

## Credits

Idea and direction: Igor Jeremić ([@ijdigital](https://github.com/ijdigital) on GitHub). Built with [Thilo-AI](https://thilo-ai.com).

The way of drawing is inspired by [Visualize](https://github.com/Aaryan1524/Visualize) by [Aaryan1524](https://github.com/Aaryan1524), MIT license. It is not installed and none of its code is used.

## License

MIT, see [LICENSE](LICENSE).
