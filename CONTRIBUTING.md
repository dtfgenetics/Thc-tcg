# Contributing
Start from main, read README, DEVELOPER_HANDOVER and architecture decision 001. Use a short scoped feature branch. Human developers and agents follow the same process. Do not send secrets, production data or private player state to logs.

## Lanes
Engine: rules and parity fixtures. Protocol/server: command validation, player views, persistence and sockets; jointly review protocol changes with web. Data/collection: migrations and ownership. Web: client UI. Catalog/print: breeder evidence, approved asset hashes and card metadata. Release: exact-head review and integration. Assign an issue and one lane before edits. Coordinate cross-lane interfaces; do not let multiple agents overwrite catalog/rules or merge independently.

## Code notation
Document module purpose and trust boundary at the top. Exported functions describe input, return value, failure mode and side effects (JSDoc or TypeScript). Comments explain WHY a rule, timing window, security check or invariant exists; avoid restating obvious syntax. Reference a rule/effect ID for nontrivial mechanics. Mark unresolved requirements with an issue reference and a failing/held test, not an invented implementation. Keep functions small, deterministic where applicable. Use explicit units, consistent identifiers, and no silent coercion. Preserve baseline verbatim; annotate in adapter and documentation rather than changing original provenance.

## Tests and change control
Run repository tests with Node 22: `node --test games/genetic-wars/test/*.test.mjs packages/protocol/commands.test.mjs`. Run baseline npm check and renderer tests after import. A rules change requires before/after examples, regression and owner approval plus version update. Card editions preserve gameplay identity and exact artwork SHA; no undocumented stats, breeder claims, purchases or release-state promotion. Review release gates in ADR 001. Never use force pushes to shared branches or bypass failing required checks.

## Pull request
Include purpose, scope, source/provenance, tests and results, security/hidden info, affected data versions, unresolved issues and rollback. No claims of live deployment based solely on a commit. Keep historical source imports separate from new work.
