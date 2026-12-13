# Genetic Wars card restoration — owner-approved workflow (2026-12-13)

## Scope and inventory
Working inventory from the collection count: 528 card appearances (316 strain, 200 Magic/Trap combined, 12 Environment), across 127 source images. These are intake counts, including repeated cards and alternate designs, not unique playable identities. Reconcile against a per-source and per-position manifest before treating the counts as exhaustive. Seven canonical emblem assets are excluded. The existing 140-strain register, 57 historical image audit rows and 68 recent appearance rows are separate records; do not add them to 528.

## Execution order and acceptance
1. Archive: recover original source bytes, hash SHA-256, record original names, pixel dimensions, source provenance, duplicate content and retrieval failures. Never overwrite original files.
2. Extract: record each card rectangle, source hash and row/column; preserve aspect ratio and original artwork. Inspect every crop; flag incomplete cards and ambiguous layouts.
3. Identify: classify Strain, Equipment/Magic, Pressure/Trap, Environment, or unknown. Link to stable collector/gameplay IDs only with sufficient identity evidence. Keep artwork editions distinct from game definitions. Record rejected artwork for reassignment, not deletion.
4. Reconcile: distinguish original breeder, specific edition breeder, source stock, maternal/paternal parents and collaboration. Use documented owner records and edition-specific sources; leave unresolved claims unverified. Compare stats, abilities, costs, trigger/duration and type against the canonical runtime and separately record proposed changes. Do not infer release approval from prototype data.
5. Art: preserve original characters where appropriate; isolate clean art from old text/badges; retain variants and flag duplicated or wrong artwork. Lock premium ornamental templates for all four categories before mass export.
6. Emblems: use the seven exact registered PNGs with checksum verification. Strain upper-left, single or overlapping Chimera, both labels legible; Environment central, Duo centered; no emblem for Magic/Trap. Do not infer secondary type from art. Separate proposed types from approved runtime types.
7. Composition: deterministic text and image layers from verified data, no generated typography; validate text fits, safe margins, identifiers, artwork provenance and no stale badges. No rule/stat/cost changes without separate review.
8. Digital integration: immutable art editions mapped to existing gameplay IDs; verify visibility rules, asset availability and catalog agreement. Unapproved definitions and art remain review-only.
9. Print: 2.5 x 3.5 inches, 1500 x 2100 px at 600 PPI, 1650 x 2250 px bleed master; report native source resolution separately. US Letter 3x3 trim-only home proofs with shared edges and actual-size printing; printer-specific commercial bleed and physical proof are separate.
10. Release: all required data, art, emblem, game and print gates must pass. Preserve originals and archived variants. No seed purchasing or website changes.

## Work queue
Strain appearances first (316 working estimate), then Magic/Trap (200), then Environment (12). Prioritize confirmed DTF and collaboration entries. Use `catalog/full-collection-reconciliation-20261213.json` as the current correction worklist, not a released catalog. Existing proof exports are not premium print masters.

For each appearance retain: source hash, crop rectangle, category, printed name and ID, mapped identity or hold reason, art edition/hash, corrections, breeder evidence and scope, type approval, gameplay approval, artwork approval, print QA and release state. Count reviewed, corrected, duplicate, held, and released separately; a hold cannot count as released.

## Non-goals
No regeneration of approved emblems, no automatic allocation of IDs, no unverified attribution, no stretching, no mass publication of unreviewed proofs. No changes to the frozen Genesis baseline.
