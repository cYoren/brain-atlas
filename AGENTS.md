# Brain Atlas: agent and docs guide

<!-- Status: current. Last verified: 2026-12-26 against main 5151571.
Owner: this file owns the docs index and docs write rules.
Supersedes or expiry: none, update in the same PR that changes a doc,
a view, a data pipeline or a generated file listed below. -->

Static site, no build step, no backend. Code and data are the truth:
code and live site > README and this file > any dated note. A doc with
no status, date or index entry below is unverified: check it against
the code before citing it.

## Docs index

This repo has one Markdown doc. `docs/` holds screenshots only, it is
not a docs folder, so do not add an index there.

| File | Status | Owns |
| --- | --- | --- |
| `README.md` | current | What the atlas does, how to run it, and the layout summary. Points at the owners below instead of copying their facts. |
| `llms.txt` | current | Short citable summary for AI assistants and generative search. Points at README, CITATION.cff and the live site; copies no map counts or licence terms beyond the pointer. |
| `AGENTS.md` | current | This index, the canonical owners and the docs write rules. |
| `CITATION.cff` | current | Citation metadata, version and release date. The only place a version or release date is written. |
| `LICENSE`, `NOTICE` | current | Code licence and attribution. Never paraphrase them into a new claim elsewhere. |
| `sitemap.xml`, `robots.txt` | current | The public URL and its last-modified date. Update `lastmod` in the same PR as a public-facing change. |
| `docs/screenshots/` | current assets | README screenshots. Replace them in the same PR that changes the view they show. |

## Canonical owners, one per fact

- Map inventory, counts, values and per-map paper links: the data
  files under `data/` (starting at `data/maps.json`). Never copy a
  map count, a study count or a value into README or any doc: point
  at the data instead, counts drift on every import.
- Per-source licences for bundled maps, atlases and templates: the
  in-app Licences section. README and NOTICE only point at it.
- Version and release date: `CITATION.cff` only.
- Feature list and layout: README, updated in the same PR that adds
  or removes a view, a top-level script or a data pipeline. The
  scripts line already drifted once when the NeuroVault importer
  landed without a README update, that is the failure this rule
  exists to stop.
- URL parameters (`?map=`, `?embed=1`, `?nv=`, `?staging`): the code
  that parses them (`share.js`, `ownmap.js`, `app.js`). README
  documents them, and a parameter change updates README in the
  same PR.

## Generated and vendored, never hand-edit

- `data/` files written by `scripts/import_neurovault.py`: fix the
  importer or its spec (`scripts/curated_neurovault_batch.json`) and
  rerun it, never edit the output JSON or `.bin` files by hand.
- `data/brain-lite.json` from `scripts/make-dither-brain.py`,
  `data/deep.json` from `scripts/deep_structures.py`, and the icons
  and favicons from `scripts/make-icon.py`: regenerate, do not patch.
- `vendor/` (three.js, OrbitControls, d3) and `fonts/` are vendored
  with their own licences: exempt from docs headers, replace whole
  files on upgrade and keep their notices.
- Screenshots, icons and preview images are assets, not docs: no
  status headers.

## Docs write rules

- A new doc needs an index entry above, a status header (current,
  superseded, archived or historical, plus last verified, owner,
  and a supersedes or expiry line) in the same PR. User-facing
  files such as README carry the header as an HTML comment.
- Snapshot types (audit, plan, handoff, status report) are born
  historical: date them in the name or header, keep them out of
  README and this index's current rows, and say when they stop
  being current. Entry points point at this index and README,
  never at a dated snapshot.
- No new top-level doc when an owner above already owns the topic:
  extend the owner instead.
- Fix or flag a wrong doc in the PR that found it, do not leave it
  for a later cleanup.
- Never copy a count, version, date or licence claim from its owner
  into another doc. Link to the owner.
