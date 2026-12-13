# AGENTS.md
Read README.md, docs/DEVELOPER_HANDOVER.md and docs/architecture/001-online-tcg.md before editing. CONTRIBUTING.md applies to automated and human contributors.

- This is dtfgenetics/Thc-tcg. Never publish to the unrelated THC website or Strain Showdown. Preserve disabled seed purchases.
- Inspect current main/branch, avoid duplicate PRs, scope work to one lane, and coordinate overlapping files.
- Preserve original Genesis 1.6 snapshot under vendor/genesis-1.6 after verified import; do not modify it to implement new mechanics. Extract and annotate in packages/engine.
- Keep historical roster snapshots distinct from runtime and released catalogs. Never infer approval from executable prototypes or visually approved art. Preserve all seven exact original PNGs, type IDs, collector/gameplay ID mapping, lineage and breeder credit.
- Server owns state, RNG, legality, identity, clocks and rewards. No private state in client responses, logs or public replays. Client shape validation is not authentication.
- Implement and test actual code, record rationale, report exact SHA, verify remote branch and CI. Do not invent success. Production requires release coordinator and documented acceptance.
