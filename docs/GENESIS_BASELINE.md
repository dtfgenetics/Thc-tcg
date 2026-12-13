# Exact Genesis 1.6 baseline

Canonical repository path: `vendor/genesis-1.6/`. All 46 tracked files of the pinned source tree are imported without edits. This replaces the earlier partial `vendor/genesis-1.6-runtime/` import; its history remains in Git.

- Original source commit: `58f115a3913d4485c37f951dc73d8adfa9276d3d`
- Original source tree: `571d931be5b3f656e1d1abcd909bfa75a78ddf06`
- Original bundle: Genetic_Wars_Genesis_1_6.bundle
- Bundle SHA-256: babac3f98c27d9b3300fca8e8146e6948844907649f723a4009e55a6ccbfe7da
- Source ZIP SHA-256: 46232c7d1eae141cc5d7cce64c70f2f6ddd1323becca8de077ba705203f236c2

## Verify and use

From the repository root:

```sh
git rev-parse HEAD:vendor/genesis-1.6
node --test packages/engine/runtime-import.test.mjs
node games/genetic-wars/content/verify-emblems.mjs vendor/genesis-1.6
````

The first command must return the original tree hash above. The third command uses the canonical root layout, not the historical --bundle layout. The original `scripts/import-genesis-baseline.sh` remains for disaster recovery and refuses to overwrite an existing vendor directory.

Run the baseline tools in a scratch copy rather than changing the frozen tree:

```sh
tmp=$(mktemp -d)
cp -R vendor/genesis-1.6/. "$tmp/"
(cd "$tmp" && npm run check)
python -m pip install -r "$tmp/requirements.txt"
(cd "$tmp" && python -m unittest test_render.py && python sync_catalog.py)
````

## File ownership and next integration

- engine.js, rules.json, cards.json, effects.json: executable alpha and rules data. Adapt from packages/engine; do not fork the engine.
- master.json, slots.json, genesis-expansion.tsv, sync-genesis-expansion.js, expand-environments.js, sync-environments.js, sync_catalog.py and catalog.sqlite: original catalog source, projections and derived database. Future release data belongs in packages/catalog; historical and proposed rosters remain distinct.
- render_card.py, card-contract.js/css, assets/environment/*.png, test_render.py: original card composition and exact approved emblem assets. Future production print tooling belongs in packages/print. The historical renderer is a proof tool, not final release approval.
- ui.html, build.js, index.html, browser_check.py: local two-player reference UI, build and browser smoke test. Future public web app belongs in apps/web and must use authorized server projections.
- test.js, genesis-match.test.js, canonical-environment.test.js, verify.js, validate-contract.js, balance-audit.js and balance-report.json: original regression and balance tooling. New tests and adapters belong outside the frozen vendor tree.

Source recovery is not competitive balance, print release, artwork licensing or production multiplayer approval. No live deployment. Browser and full online two-client acceptance remain separate gates. See developer handover and issue #5 for authoritative engine and private player views.
