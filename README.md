# Brain Atlas

Interactive 3D viewer for brain maps and territories. Browse maps by category, disorder and behavior, inspect a map in the Explorer, compare two maps side by side in Yoked, and explore cortical surfaces, tractography and TMS targets.

Static site, no build step, no backend.

## Run locally

```
python3 -m http.server 8000
```

Open http://localhost:8000.

## Layout

- `index.html`, `style.css`: page shell, HUD and styles
- `app.js`: main app (grid, explorer, yoked, index, metascience)
- `tms.js`, `decimate.js`, `ephys.js`, `flow.js`: the TMS, 3D cortex, ephys and flow views
- `static.js`, `core.js`, `lib.js`: data loading and helpers
- `vendor/`: three.js, OrbitControls, d3
- `data/`: maps, cards, voxel volumes, connectome and parcellation
- `tms/`: TMS studies and sites tables

`?staging` in the URL unlocks the full tab bar (Grid, Explorer, Yoked, TMS and so on); without it the site opens the single Explore view.

## Licences

Code: MIT (see `LICENSE`). `vendor/` keeps its own notices (three.js MIT, d3 ISC). The bundled maps, atlases and templates keep the licences of their sources; the in-app Licences section lists them.

Research tool, not for clinical decisions.
