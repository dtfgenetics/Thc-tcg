# Developer handover
Updated 2026-12-13. Source of truth for current repository scope, not a claim of release.

## What landed
PR #2 merged at a269f96358ba23a995ca648d05e00edb52627948; both Genetic Wars Core and Genetic Wars Protocol push workflows passed on that exact main commit. PR #1 recorded the print/release intake audit. The complete recovered Genesis 1.6 tree (46 files, including all seven original PNGs) is integrated at vendor/genesis-1.6. The tree matches 571d931be5b3f656e1d1abcd909bfa75a78ddf06 exactly. See GENESIS_BASELINE.md for verified source and reproducible recovery. The import script was tested in a clean temporary repository: all 46 files staged with the exact original Git tree hash; a repeat import was rejected. Do not confuse prototype validation with production qualification.

| Current path | Function | Why it exists |
|---|---|---|
| games/genetic-wars/engine/catalog.mjs | Validates identities, environment definitions, bonus arithmetic and emblem placement | Shared metadata rules independent of UI |
| games/genetic-wars/content/breeder-intake.mjs | Validates pending breeder submissions | Prevent unreviewed entries entering release catalog |
| games/genetic-wars/content/verify-emblems.mjs | Checks seven original PNG SHA-256 hashes | Prevent substitutions and redraws |
| games/genetic-wars/test/ | Tests above modules | Protect migration behavior |
| packages/protocol/commands.mjs | Strict client command shape validator | Reject unexpected actor/dice/damage fields; does NOT authorize or resolve actions |
| packages/protocol/commands.test.mjs | Protocol regression suite | Prevent wire schema regressions |
| docs/genetic-wars/card-roster.json | Earlier roster snapshot | Historical compatibility, not current released runtime |
| docs/genetic-wars/genesis-1.6-runtime-register.json | Newer runtime register reference | Reconcile stable IDs with actual recovered runtime |
| docs/genetic-wars/genesis-140-proposal.json | Proposed 140 strain roster | Evidence and expansion planning, not approved gameplay |
| docs/genetic-wars/genesis-56-proposal.json and genesis-84-proposal.json | Historical expansion proposals | Preserve provenance, do not concatenate blindly |
| catalog/card-release-audit-20261213.json | Artwork intake and conflicts | Release candidates are not approved masters |
| docs/migration-*-manifest.json | Source commits and blob hashes | Track transferred website-side files |

## Intended boundaries (not yet built unless shown above)
apps/web: presentation and user input. apps/server: authenticated seat, command ordering, transaction, secure randomness, timeouts and personalized view. packages/engine: deterministic mechanics, no transport or database. packages/protocol: commands/events and projections. packages/catalog: canonical released versioned data. packages/print: original PNGs and proof composition. db/migrations: durable account, inventory, deck and match records. Preserve existing games/genetic-wars modules until extraction has tests; never create a second competing rules engine.

## Legacy engine reading order
vendor/genesis-1.6/README.md and RULES.md describe the historical alpha. rules.json configures constraints. cards.json is executable card projection; master.json contains roster/visual metadata; effects.json records effect definitions. engine.js holds turn, state mutation, equipment, pressure, combat, environment and victory. test.js and genesis-match.test.js cover engine behavior; canonical-environment.test.js covers type arithmetic; validate-contract.js checks asset integrity; sync-genesis-expansion.js and expand-environments.js build or verify projections; build.js embeds data and engine into index.html from ui.html; render_card.py composes proofs; sync_catalog.py builds derived SQLite. SQLite is not the future multiplayer database. Do not edit generated index.html or catalog.sqlite by hand. Historical README's repo-not-confirmed statement is superseded by this repo but preserved verbatim in baseline.

## Known risks / open decisions
- Raw legacy engine defaults to Math.random, both eligible for Ascension, accepts die values and mutable indexes. Pending combat references objects; naive JSON cloning loses identity. Adapter must preserve references or replace them with stable IDs with parity tests.
- Hidden hand, deck, set traps, concealed cards, pending stack, private logs cannot be broadcast as raw state. Construct allowlisted views and test both seats.
- Duplicate collector numbers, conflicting art/stat/lineage and incorrect breeder credits require review. Stable gameplay IDs must not be silently reallocated. No rare/epic badges or Seed Man on canonical future templates; exact seven emblems.
- Founding versus expansion bot runs 64/200 expansion wins; not balanced competitive evidence. Historical card values differ across artwork and runtime; keep both and record owner resolution.
- Bubble Shield semantics, replacement when field is full, complete reaction timing and competitive Ascension eligibility still need formal approval; no unverified physical seed possession bonus online.
- No hosting provider, public domain, payment, peer trading or production DB provisioned. No production credentials in source.

## First work tickets / acceptance
1. M0 exact source migration: verify the frozen subtree hash and full regression workflow. No duplicate runtime directory; preserve this baseline verbatim.
2. M1 engine adapter: stable per-match IDs, explicit RNG, authorization boundary, clone/rollback preserving references, parity tests; command parser is not sufficient.
3. M1 player views: test hidden information, spectators denied by default, redacted replays; only server may use raw state.
4. M2 data: versioned PostgreSQL migrations, account/inventory/deck ownership, transactional idempotency, release-only deck validation.
5. M3 multiplayer: two independent sessions, stale/retry/concurrent commands, restart/reconnect, deadlines, terminal settlement exactly once.
6. M4 web: responsive board, collection, deck editor, invite lobby, practice using same engine. M5 card approval. M6 staging and production after verification.

## Definition of done
Every PR declares lane, issue, rationale, actual files changed, rule/catalog impact, test commands and results, limitations and follow-up. Merge only when exact-head CI is green and review gates are met. Read back main and report commit SHA. Deployment is separate: verify running build identity and two-client acceptance. Only release coordinator promotes production.
