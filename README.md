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
- `tms.js`, `ephys.js`, `flow.js`: the TMS, ephys and flow views
- `static.js`, `core.js`, `lib.js`: data loading and helpers
- `vendor/`: three.js, OrbitControls, d3
- `data/`: maps, cards, voxel volumes, connectome and parcellation
- `tms/`: TMS studies and sites tables

`?staging` in the URL unlocks the full tab bar (Grid, Map detail, Compare two, Favorites, Search, Metascience, TMS targets); without it the site opens the single Explore view.

## Licences

Code: MIT (see `LICENSE`). `vendor/` keeps its own notices (three.js MIT, d3 ISC). `fonts/` is SIL OFL 1.1. The bundled maps, atlases and templates keep the licences of their sources; the in-app Licences section lists them.

Research tool, not for clinical decisions.
