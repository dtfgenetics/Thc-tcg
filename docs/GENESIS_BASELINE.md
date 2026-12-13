# Recover exact Genesis 1.6 baseline
The full local bundle was recovered and verified on 2026-12-13. This document does not assert that its bytes are already in GitHub.
Source commit: 58f115a3913d4485c37f951dc73d8adfa9276d3d
Source tree: 571d931be5b3f656e1d1abcd909bfa75a78ddf06
Bundle filename: Genetic_Wars_Genesis_1_6.bundle
Bundle SHA-256: babac3f98c27d9b3300fca8e8146e6948844907649f723a4009e55a6ccbfe7da
Source ZIP SHA-256: 46232c7d1eae141cc5d7cce64c70f2f6ddd1323becca8de077ba705203f236c2

## Import from a network-enabled developer workstation
Obtain the original bundle from the owner handoff. Clone this repository, create a feature branch from main, and from repo root execute:
    bash scripts/import-genesis-baseline.sh /absolute/path/Genetic_Wars_Genesis_1_6.bundle

This script checks the bundle checksum, expected commit and tree, and stages the exact tracked snapshot in vendor/genesis-1.6 without overwriting. Review git status and staged contents. Do not commit generated caches. Run:
    (cd vendor/genesis-1.6 && npm run check)
    (cd vendor/genesis-1.6 && python -m pip install -r requirements.txt && python -m unittest test_render.py)
    node games/genetic-wars/content/verify-emblems.mjs --bundle vendor/genesis-1.6
After review commit and push the feature branch, open PR, verify exact-head CI. Copy original emblems to games/genetic-wars/assets/environment only in a reviewed follow-up or same PR with hash check and provenance. No need to recreate art. The baseline is a frozen provenance snapshot, not live runtime; preserve historical docs and CI under vendor, do not execute nested workflow files as repository workflows.

## Local verification results
npm test: 39 regressions, 1570 environment scenarios, 137 mappings, 13 ability scenarios, 398 seeded complete matches, 2,177,204 isolated combat scenarios; catalog and seven emblem SHA checks passed. npm run build passed; python -m unittest test_render.py passed 3 tests. Browser and real network multiplayer not verified. Expansion vs founding 64 wins/200 with Ascension disabled. The 140 registered strains include 3 held, not 140 approved playable cards. The original bundle also retains old historical Git refs; import only the pinned commit tree.

## Blocker
The execution container cannot resolve github.com for a direct Git push. GitHub connector can commit text but the exact full binary/source bundle is not available as remote Git objects. A developer with the bundle and authenticated Git access can complete this import without manual reconstruction. Do not set localBundleImported=true or claim artwork release until remote readback proves it.
