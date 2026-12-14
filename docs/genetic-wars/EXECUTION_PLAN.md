# Genetic Wars execution plan

Parent tracker: #28. Existing lanes: #5 engine, #6 persistence/multiplayer, #7 catalog/print. This is a work queue, not release approval. Baseline inspected: 7b119a9cd2acb527d2536f7fd00e389ad51ac8e8.

## How to resume

Read this file, `execution-plan.json`, AGENTS.md and ADR 001. Run `node scripts/check-execution-plan.mjs` to validate dependencies and print eligible work. Select one task, inspect current main and open PRs, claim lane in the issue, implement/test on a scoped branch, verify SHA and asset hashes, record evidence in registry. Mark verified only when acceptance and applicable owner approval are satisfied. Keep work moving on independent lanes; report blockers explicitly. Never silently change gameplay or genetics, overwrite originals, modify frozen vendor or publish the unrelated THC site. No seed sales.

## Baseline measurements
- recordedAppearances: 414 (prior submitted appearances; overlap and alternatives)
- printReviewAppearances: 45 (five previously produced nine-card sheets; not final approved)
- canonicalLocalPrototypes: 194 (main docs/LOCAL_DECK_EDITOR.md; includes 138 strains, 28 environments, 15 Equipment, 13 Pressure)
- missingMappings: 172 (main catalog/missing-artwork-queue.json; 116 strain, 28 Environment, 15 Equipment, 13 Pressure)
- plannedEnvironments: 38 (main catalog/environment-master-log.json; 28 prototypes and 10 drafts)
- collisionGroups: 59 (PR #26 review snapshot)
- statConflictAppearances: 43 (PR #26 review snapshot)

## Work packages

| ID | Lane | Status | Depends on | Work | Acceptance |
|---|---|---|---|---|---|
| A01 | catalog/print | ready | — | Recover and index remaining source images | Drive inventory with source ID, SHA-256, native dimensions, card/edition candidates; account for every file; never delete originals |
| A02 | catalog/print | queued | A01 | Reconcile artwork mappings | All 172 baseline unmapped runtime IDs have a verified source mapping or explicit missing/repair reason; duplicate editions kept separately |
| A03 | catalog/print | ready | — | Qualify existing artwork migration | PR #25 and #23 exact-head checks, source hashes, ownership/approval and scope verified; no unapproved release |
| C01 | catalog/print | ready | — | Resolve identities and collector numbers | Review all 59 collision groups and 33 multi-ID name groups; preserve printed IDs; approved unique stable mappings |
| C02 | catalog/print | ready | — | Verify breeder, generation and lineage | Every release candidate has verified attribution or held status; supplier, original breeder, generation producer, collaborators and parents separate |
| C03 | catalog/print | queued | C01 | Finalize environment assignments | Every strain has 1–4 distinct canonical types; common 1–2, exceptional 3–4; exact original emblems; six missing legacy assignments reviewed |
| C04 | catalog/print | queued | C01 | Reconcile stats and effect wording | 43 conflict appearances resolved or held; support proposals mapped to existing effects or explicitly held; timing/duration specified |
| P01 | catalog/print | ready | — | Qualify lossless minimal-overlay production | Actual-size nine-card acceptance proof, no pixel changes outside edit masks, emblem hash validation, no stretching, lossless image streams, physical print inspection |
| P02 | catalog/print | queued | A02, C02, C03, C04, P01 | Restore and approve strain art | All selected release strains have approved original-resolution master, corrected data, mask diff and print QA; held cards excluded |
| P03 | catalog/print | queued | A02, P01 | Complete Environment art and support cards | 28 prototype environments mapped or held; seven known missing standalone candidates searched; Magic/Trap exact wording and distinct visuals checked |
| P04 | catalog/print | queued | P02, P03, C04 | Publish candidate print masters | Approved masters, lossless 3×3 US Letter sheets at 100% size, 2.5×3.5-inch trim, shared cut lines; commercial bleed on separate larger stock; physical test signoff |
| E01 | engine | ready | — | Qualify authoritative engine boundary | Parity, illegal action atomicity, private views, server RNG, stable instance IDs and replay fixtures pass on exact head |
| E02 | engine | queued | E01, C03 | Implement one-to-four-type Chimera rules | Test all 98 type sets, duplicates rejected, per-distinct-match bonuses and single active environment; no rules change without versioned owner approval |
| E03 | engine | queued | E01, C04 | Implement approved support effects | Each release effect has executable handler, legal trigger, target, duration and tests; unsupported concepts held |
| E04 | engine | queued | E02, E03 | Balance and practice opponent | Seeded reproducible matches, starter archetypes compared, effect/Ascension simulations and human feedback; bot uses legal actions |
| N01 | protocol/server | queued | E01 | Qualify private HTTP multiplayer | PR #21 exact-head tests; two separate clients, credentials, stale and duplicate actions, privacy and malformed input; no public exposure |
| D01 | data/collection | ready | — | Implement persistence and ownership | Versioned PostgreSQL migrations tested on isolated DB; owner-scoped decks/inventory; immutable catalog and match snapshots; idempotent ledger |
| N02 | protocol/server | queued | N01, D01 | Durable multiplayer and reconnect | Atomic command and event persistence; restart/reconnect, deadlines, concurrent commands, one terminal settlement; private data never leaks |
| W01 | web | ready | — | Define responsive battlefield and shared asset kit | Approved card back, board, six dice faces, status icons, LP and phase controls; mobile and desktop design checks |
| W02 | web | queued | W01, E01 | Build playable responsive interface | Mobile/desktop board, expanded inspector, hand/field, legal action controls, accessible keyboard/touch and practice UI |
| W03 | web | queued | W02, D01, N02 | Collections, deck builder and private lobby | Account/collection, search by breeder/type/generation, owned 30-card decks, invite/join, reconnect and results work |
| R01 | release | ready | — | Coordinate integration and existing PR gates | Eight current PRs triaged individually; exact-head required checks and review, no force merge or overlapping catalog writes |
| R02 | release | queued | P04, E04, W03, R01 | Approve synchronized digital/physical release | Immutable catalog+rules+edition manifest; identical printed and digital stats, approved art hashes, held cards unavailable; owner signoff |
| R03 | release | queued | R02, N02 | Stage and qualify online game | Two independent browsers and phones complete matches; reconnect, privacy, load, backups/restore, TLS, monitoring and rollback verified |
| R04 | release | queued | R03 | Publish and verify release | Owner approval, exact deployed SHA/manifest, smoke tests and print package verified; rollback recorded |

## First execution wave

- A01: recover source bytes and build high-resolution source inventory.
- A03: qualify existing binary migration; do not duplicate open PRs.
- C01/C02: owner decisions on identity and verified breeder records; catalog lane must serialize overlapping edits.
- P01: acceptance sheet and print pipeline; only minimal overlays, no full redraw.
- E01: authoritative boundary and privacy qualification.
- D01: persistent collections schema, isolated test DB.
- W01: missing shared asset kit and responsive board.
- R01: qualify and coordinate existing PRs.

N01 follows E01; production release waits for R02–R04. Initial plan has no verified work-package completions; existing proofs and code are inputs rather than approval. Hosting, owner decisions and physical print tests remain external gates. No new runtime or artwork changes in this planning commit.

## Detailed product requirements and implementation evidence

See [GAME_REQUIREMENTS.md](GAME_REQUIREMENTS.md) and [game-requirements.json](game-requirements.json) for 30 acceptance requirements attached to existing tasks, scope priorities and explicit owner decisions. Partial implementation evidence is recorded in execution-plan.json; it does not promote work packages or approve cards.
