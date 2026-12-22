# Genetic Wars Genesis — shared engineering contract

Start from the same verified Git baseline; do not create competing catalogs or overwrite another agent's branch. The remote repository is not established/verified in this environment. Do not claim the snapshot is remotely merged. Use one task branch per responsibility and review the diff before integration.

## Sources of truth
- `master.json`: collector IDs, approved environment type IDs and artwork checksums, card production register, proposed type assignments and boost definitions. Original PNGs in `assets/environment/` are immutable unless the owner approves a new asset revision.
- `cards.json`, `rules.json`, `effects.json`, `slots.json`: gameplay definitions. Existing engine IDs are permanent; collector IDs are independent. The projection `node sync-environments.js` copies the owned Environment fields and mapped strain types from master to runtime. Never copy disputed strain ATK, DEF, ability, or lineage automatically.
- `engine.js`: gameplay state machine; `card-contract.js` and `.css`: digital/print prototype card presentation; `render_card.py`: deterministic 400-PPI proof composition, not final premium frame artwork. `index.html` and `catalog.sqlite` are generated; never hand-edit them.

## Locked art contract
THC only at top. No Seed Man or rarity. The original seven PNGs, not redraws, appear in the center on Environment cards and upper left on Strain cards. Duo/Chimera show two original emblems side by side, in stored order. Genetic Wars TCG at bottom; breeder DTF centered above it on DTF-bred strains, actual breeder for others. Collector ID remains stable. Generate one standalone artwork-only scene per card: no typography, emblem, stats, collage or border. The renderer adds these elements. Print proof 1000×1400 at 400 PPI, final physical 2.5×3.5 inches. Never release an image on visual approximation or unreviewed gameplay text.

## Parallel work lanes
| Lane | Owns | Next deliverable |
|---|---|---|
| A: engine | engine.js, test.js, response tests | validate all legal timing windows, pressure/equipment interactions, explicit type changes and replay |
| B: catalog | master.json, cards/effects/slots JSON, projection and validation | reconcile 32 strain mappings; 021–032 are new candidate lines with unknown breeder/lineage and approved effects, maintain stable IDs; no invented pedigree |
| C: art pipeline | assets, render_card.py, test_render.py, card-contract.* | one artwork-only input per card, exact asset placement, premium frame template and visual approval |
| D: game UI | ui.html, build.js, browser_check.py | mobile gameplay, deck builder and readable card gallery; hide concealed metadata |
| E: release | CI, docs, integration review | exact-head tests, review collisions, merge one verified branch at a time |

Agent handoff must include base SHA, branch/commit, changed paths, commands/results, unresolved issues and next non-overlapping task. Never report a pending remote push as complete. No seed-purchasing changes. Never change rules or boost values solely for appearance.

## Checks
`npm run check`; `python test_render.py`; `python sync_catalog.py`; `python browser_check.py` (with Playwright Chromium installed). Regenerate `index.html` and SQLite after catalog changes. Check the resulting diff and test exact head. No Lighthouse requirement.

## Expansion review
Do not mark 021–032 released or claim they were bred by DTF. Preserve their assigned collector IDs, proposed Environment types, and tested ability handlers until owner review. Run `npm run balance` and `npm test` after changes; the current simple-bot expansion deck is underpowered at 32% wins, not a balanced competitive release.
