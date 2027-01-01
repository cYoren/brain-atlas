<!-- Status: current. Last verified: 2026-12-26 against main 5151571.
Owner: feature list, run instructions and layout summary. Map counts and
values live in data/, version in CITATION.cff, per-source licences in the
in-app Licences section. Docs index and write rules: AGENTS.md.
Supersedes or expiry: none, update in the same PR that adds or removes a
view, a top-level script or a data pipeline. -->

# Brain Atlas

[![Open the live atlas](https://img.shields.io/badge/open-cyoren.github.io%2Fbrain--atlas-6a35f0)](https://cyoren.github.io/brain-atlas/)
[![Licence: Apache-2.0](https://img.shields.io/badge/licence-Apache--2.0-6a35f0)](LICENSE)

**Brain Atlas is an interactive 3D brain atlas of published brain maps.** See where depression, Parkinson's disease, OCD and other disorders and behaviors show up on one cortex you can turn, with every map linked to its paper and source files.

It is built for neuroscience researchers, neurology and psychiatry
trainees, and teachers who need to find, compare and cite published brain
maps, and for anyone who wants to see their own NIfTI map on the same 3D
cortex. AI assistants and other tools can read the short citable summary in
[llms.txt](llms.txt).

Open it at **[cyoren.github.io/brain-atlas](https://cyoren.github.io/brain-atlas/)**. The full atlas (Grid, Map detail, Compare two, Favorites, Search, Metascience and TMS targets) opens with `?staging` in the URL: [cyoren.github.io/brain-atlas/?staging](https://cyoren.github.io/brain-atlas/?staging).

![Brain Atlas showing a published depression map on a 3D brain, with the paper, colour bar and strongest points beside it](docs/screenshots/simple-desktop.jpg)

## What you can do

- **Explore a map in 3D**: turn, zoom and tap any spot to see which studies found something there. Add white matter pathways and scalp sensor positions.
- **Browse the Grid**: maps from the field's leading groups, grouped by category, disorder and behavior.
- **Compare two maps** side by side under one camera, on the same brain.
- **Search every map**, list the strongest maps at a point, and save Favorites.
- **Inspect one map in full**: its colour bar in words, strongest points, method, paper and source files.
- **Check the evidence**: Metascience shows how much published maps agree, competing maps for the same disorder, and group against group.
- **See TMS targets**: where sham-controlled rTMS trials aimed and what each spot reaches across every map.
- **Study the brain**: a guided tour of the brain's parts step by step, with a quiz and a source for every fact.
- **Export for papers and videos**: download the current 3D view as a high-resolution PNG (dark or transparent background), record a short WebM clip while the brain turns, or download the cortex as a GLB 3D model with the map baked into vertex colours for Blender and video work.
- **Share and embed**: every map has a link (`?map=<id>`), a copy-ready citation (Brain Atlas plus the map's paper), and an iframe embed (`?embed=1&map=<id>`).
- **Render your own map**: drop in a NIfTI file (`.nii` or `.nii.gz`) or search NeuroVault, and view it on the same 3D cortex with a threshold slider. Your files stay in your browser.

![Brain Atlas Study mode showing the hippocampus on a 3D brain with sourced facts](docs/screenshots/study-desktop.jpg)

## Maps and data

Brain Atlas brings together published maps that are usually scattered across papers, supplements and repositories:

- lesion network maps of disorders and behaviors
- DBS sweet spots and stimulation targets
- white matter tracts and dysfunctomes
- coordinate and transdiagnostic meta-analyses
- multivariate brain signatures
- behaviors including memory, pain, aphantasia and political behavior

Every map keeps its authors' values and links to its paper and source files. The base layers are the fsaverage5 pial and inflated surfaces, the MNI152 2 mm template, Harvard-Oxford labels and the Desikan-Killiany parcellation. The in-app Licences section lists each source and what its licence allows.

## Run locally

Static site, no build step, no backend.

```
python3 -m http.server 8000
```

Open http://localhost:8000.

## Layout

- `index.html`, `style.css`: page shell and styles. The interface colours are the tokens at the top of `style.css`; map data keeps its own colour ramps
- `fonts/`: Archivo, self-hosted (SIL OFL 1.1, see `fonts/OFL.txt`)
- `app.js`: main app (Grid, Map detail, Compare two, Favorites, Search, Metascience) and the map picker
- `decimate.js`: Explore, the 3D view visitors open on
- `tms.js`: the TMS targets view
- `share.js`: URL state for `?map=`, the Share dialog (link, embed code, citation) and `?embed=1` mode
- `studio.js`: the Export panel: PNG at 1x to 4x, WebM recording, and a GLB writer for the pial mesh with vertex colours
- `ownmap.js`: the Your map panel: NIfTI reader and sampler for local files and NeuroVault, with `?nv=<imageId>` links
- `study.js`, `data/regions.json`: the Study view, step by step through the parts of the brain, and the quiz; every fact lists its sources
- `data/deep.json`: surfaces of the deep parts, made from the Harvard-Oxford atlas by `scripts/deep_structures.py`
- `glossary.js`, `data/glossary.json`: the (i) buttons and the words they explain, each with its source
- `data/plain.json`: one plain sentence per map, and what the two ends of its color bar stand for
- `dither.js`: the turning brain in dots shown while the maps load and in About; decoration only, it carries no data. `data/brain-lite.json` is its small mesh, `brain-still.png` its still for browsers without WebGL
- `icon*`, `favicon-*`, `apple-touch-icon.png`, `manifest.webmanifest`, `preview.png`: icons and the link preview image
- `scripts/`: the NeuroVault importer (`import_neurovault.py`, spec in `curated_neurovault_batch.json`) that writes the map data under `data/`, plus how the small mesh, the deep structures and the icons are made. Generated data is regenerated with these, never hand-edited (see `AGENTS.md`)
- `static.js`, `core.js`, `lib.js`: data loading and helpers
- `vendor/`: three.js, OrbitControls, d3
- `data/`: maps, cards, voxel volumes, connectome and parcellation
- `tms/`: TMS studies and sites tables

## Use it in research

Brain Atlas is a research tool and a renderer of published brain maps. Use it to find and show where a paper's map falls on the cortex, to compare maps across studies, or to check which studies found something at a point.

If Brain Atlas or a map rendered in it helps your paper, poster or teaching, cite Brain Atlas with the metadata in [`CITATION.cff`](CITATION.cff), and cite the original paper of every map you use. Each map's paper, authors and licence are under **About this map** in the app.

Use **Export** in Explore to download a PNG figure, a WebM clip or a GLB model, and **Share** to copy the map link, an embed snippet or a citation that already includes the map's paper. To share a NeuroVault map, add `?nv=<imageId>` to the site address.

Apache License 2.0 with a [`NOTICE`](NOTICE) file: use, modify and redistribute it, including commercially, as long as you keep the copyright and NOTICE attribution and state what changed.

## Licence

Code: Apache License 2.0 (see `LICENSE` and `NOTICE`). `vendor/` keeps its own notices (three.js MIT, d3 ISC). `fonts/` is SIL OFL 1.1. The bundled maps, atlases and templates keep the licences of their sources; the in-app Licences section lists them.

Research tool, not for clinical decisions.
