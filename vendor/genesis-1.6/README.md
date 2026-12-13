# Genetic Wars TCG — Genesis 1.6 playable alpha

Versioned working baseline for coordinated development. Unzip the complete package, including `assets/environment/`, and open `index.html` or serve the directory using `python -m http.server 8000`. Local two-player prototype, not production multiplayer. `AGENTS.md` specifies file ownership and shared workflow.

## Build/test
- `npm run check` — deterministic existing engine regression, 1,570 Environment scenarios, catalog capacity, emblem hash/placement contract, rebuild UI.
- `python -m pip install -r requirements.txt` — Pillow and Playwright. Install DejaVu system fonts (Linux renderer path documented in code).
- `python test_render.py` — exact resampled image placement, invalid input and proof size tests.
- `python sync_catalog.py` — atomic rebuild of derived SQLite data with foreign-key and payload checks.
- `python -m playwright install chromium` then `python browser_check.py` — real browser smoke check (not run in current container: browser navigation policy blocks local HTTP).

## Card production
Use the canonical `master.json` collector ID to compose **one card at a time**. For example:
```
python render_card.py artwork-only.png ENV-001-proof.png --card ENV-001
python render_card.py artwork-only.png ENV-008-proof.png --card ENV-008
python render_card.py artwork-only.png strain-016-proof.png --card 016
```
The clean-art renderer composes exact checked PNGs, text and stats from the register. It marks output PROOF because final premium artwork and balance are not approved. `--repair-existing` is a limited overlay for legacy full-card proofs only; it cannot fix their text, branding or framing. Do not use as release validation. The original PNGs are 1254×1254 RGBA, verified by SHA-256; resampling for placement is permitted, redrawing or recoloring is not.

## Genesis 1.4 playtest scope
All 20 founding strains now have stable prototype gameplay IDs (S21–S26 for the six formerly unassigned). Two different legal 30-card starter decks cover all 20. New ability handlers are executable, not final balance approval. Blue Bubblegum uses 1700 ATK as the artwork proposal and retains the existing one-use combat/LP shield; this wording is explicitly held for approval. No Chimera assignment is final. Older affinity Environments remain in the legacy engine for regression compatibility but are excluded from both Genesis starter decks.

`node genesis-match.test.js`: 13 focused ability scenarios, 300 deterministic complete matches (100 founding and 200 expansion-versus-founding), 60-card conservation, LP and field bounds. Browser startup remains unverified: system Chromium denies local and localhost navigation in this execution environment.

## Genesis 1.5 balance expansion
Cards 021–032 are 12 proposed additional strains, not verified DTF lines. All seven types are now represented (8 Tropical, 4 each other type). Existing IDs 001–020 remain fixed. Experimental tuning lowers ATK on 007/009/020 from 2600/2800/2500 to 2400/2400/2300. The expansion deck is selectable in either seat and mirror mode. Run `npm run balance` for the exhaustive combat screen, which is not a match-win prediction. The simple bot won 64 of 200 expansion-versus-founding matches with Ascension disabled; defense-aware strategies and human playtests are needed before final balance. 001 still has a high isolated attack screen (85.1%). All proposed cards are held for review and unknown breeders are not invented.

## Open issues
- Dedicated remote GitHub repo not confirmed: the proposed `dtfgenetics/Genetic-Wars` returned 404 through the connector; container outbound GitHub DNS unavailable. Do not push to an unrelated repo. This is a local handoff, not a remote integration or merge.
- 207 catalog entries (188 playable prototypes, 19 draft); 1,000 allocated slots are not 1,000 playable cards. 137 of 140 roster strain mappings exist as prototypes; artwork and balance approval remain outstanding.
- Environment register preserves previously assigned ENV-008 Twilight Lagoon, 009 Sugar and Smoke, 010 Winterwood, 011 Ancient Wilds; 012 Frozen Highlands is the fifth Duo; ENV-013–028 complete the remaining 16 combinations. Later brainstormed alternative names/boost splits are not applied; each Duo match is +100/+100. Foundation distribution and Duo balance remain provisional. No Chimera designation is assigned to a strain without review.
- Legacy noncanonical affinity-based Environment prototypes remain in the engine; separate migration/retirement requires review. Real browser validation, full card asset QA, premium frame and competitive playtests outstanding.

## Genesis 1.6 runtime expansion
140 registered strains (20 per primary type), 137 playable prototypes; 085, 087 and 109 are held and excluded. 28 canonical Environments (7 single, 21 Duo). Existing collector and engine IDs preserved; new strain IDs are S101–S208 with held slots reserved, and old uncertain candidate IDs remain drafts. The `genesis-expansion.tsv` runtime projection is based on the remote Genesis 140 proposal.5 blob `0af080a559b60260faf912742a4b2037a6aac455`. Full genetic evidence and individual artwork briefs remain in the remote reference roster, not duplicated in the compact local projection. `sync-genesis-expansion.js --check` and `expand-environments.js --check` verify reproducibility. Type matchups are available in the local two-player UI. Expanded combat screening is not competitive balance approval. All third-party names are prototype references, not endorsement or final attribution.
