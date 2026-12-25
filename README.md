# Brain Atlas

Interactive 3D viewer for brain maps and territories. Browse maps by category, disorder and behavior, inspect one map in detail, compare two maps side by side, and explore cortical surfaces, tractography and TMS targets.

Static site, no build step, no backend.

## Run locally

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
- `study.js`, `data/regions.json`: the Study view: 62 parts of the brain step by step, and the quiz; every fact lists its sources
- `data/deep.json`: surfaces of the deep parts, made from the Harvard-Oxford atlas by `scripts/deep_structures.py`
- `glossary.js`, `data/glossary.json`: the (i) buttons and the words they explain, each with its source
- `data/plain.json`: one plain sentence per map, and what the two ends of its color bar stand for
- `dither.js`: the turning brain in dots shown while the maps load and in About; decoration only, it carries no data. `data/brain-lite.json` is its small mesh, `brain-still.png` its still for browsers without WebGL
- `icon*`, `favicon-*`, `apple-touch-icon.png`, `manifest.webmanifest`, `preview.png`: icons and the link preview image
- `scripts/`: how the small mesh and the icons are made
- `static.js`, `core.js`, `lib.js`: data loading and helpers
- `vendor/`: three.js, OrbitControls, d3
- `data/`: maps, cards, voxel volumes, connectome and parcellation
- `tms/`: TMS studies and sites tables

`?staging` in the URL unlocks the full tab bar (Grid, Map detail, Compare two, Favorites, Search, Metascience, TMS targets); without it the site opens the single Explore view.

## Licences

Code: MIT (see `LICENSE`). `vendor/` keeps its own notices (three.js MIT, d3 ISC). `fonts/` is SIL OFL 1.1. The bundled maps, atlases and templates keep the licences of their sources; the in-app Licences section lists them.

Research tool, not for clinical decisions.
