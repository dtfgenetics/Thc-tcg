# Genetic Wars — detailed requirements

Refs #28, execution-plan.json. Requirements refine existing packages; open status is not a claim no code exists. Launch requirements are acceptance gates, later features are deferred, decisions need owner approval.

| ID | Package | Phase | Requirement | Acceptance |
|---|---|---|---|---|
| G01 | E01 | launch | Rules freeze and examples | Complete a versioned rulebook: setup, first turn, deployment, attack/defense/concealment, replacement, ties, deck exhaustion, surrender, public/private zones. Owner approves conflicts and before/after fixtures. |
| G02 | E03 | launch | Effect contract and timing | Every launch ability declares trigger, targets, requirements, effect, duration, stacking, usage limits, disposal and response window. Test both successful and illegal cases, nested reactions and simultaneous effects. |
| G03 | E02 | launch | Chimera and multi-type matching | One to four distinct existing types; test all 98 combinations, no duplicate bonuses or emblem substitution; approve maximum boost for triple/quad before activation. |
| G04 | E04 | launch | Ascension and competitive balance | Define digital earned eligibility and fair non-purchase option, once per match, d6 server-owned, loss on leaving field; quantify counters, first-seat bias and match duration with repeated seeded and human tests. |
| G05 | E04 | launch | Starter decks and practice | Seven legal 30-card decks, legal-action AI, three heuristic presets, deterministic regression, measured difficulty and real human practice sessions. |
| G06 | W02 | launch | Tutorial and onboarding | Guided setup, draw/deploy, combat, environment, equipment, reaction and Ascension lessons using actual legal actions; restart and accessibility tests. |
| G07 | W01 | launch | Visual design system | Approved 7 exact emblems, one card back, dice 1–6, board zones, LP, status icons, card frames, inspect dialog and accessible mobile layout. No redrawn emblems. |
| G08 | W02 | launch | Playable battlefield | Mobile and desktop: own hand, three field slots per seat, draw/deck/discard/banishment, set and persistent Pressure, active Environment, priority, action target selection, match result; no hidden identity disclosure. |
| G09 | W02 | launch | Graphical practice and hot-seat | Complete a full human-vs-bot duel and two-player local duel from selection to result, without developer console; inspect cards, actionable errors, no accidental reset. |
| G10 | W03 | launch | Collection and deck management | Search/filter names, breeder, generation, type and category; inspect accurate edition; create, save, edit and validate 30-card decks, enforce combined copies and ownership server-side. |
| G11 | D01 | launch | Account, collection and initial grants | Authentication, private profiles, versioned release catalog, owned editions, idempotent starter grants, transactional ownership ledger; no purchases or trading. |
| G12 | N01 | launch | Private friend match | Invite create/join, authenticated distinct seats, one authoritative engine, legal action controls, hidden state protection; two independent browser clients complete game. |
| G13 | N02 | launch | Resilient match sessions | Persist commands, events, RNG inputs and snapshots transactionally; restart/reconnect, duplicate and stale commands, deadline policy, concession and settlement once. |
| G14 | R03 | launch | Operational safeguards | TLS staging, secrets outside source, rate limits, abuse controls, privacy-preserving logs, health and build identity, DB backup/restore, load tests, rollback. |
| G15 | A01 | launch | Source artwork and edition register | Account for original source bytes, hashes and dimensions; preserve alternate editions and rejected proofs; no new art until existing inventory searched. |
| G16 | C02 | launch | Genetics and attribution | Verified breeder, collaborators, lineage, generation, evidence and permission records; distinguish unknowns, supplier versus breeder, artwork edition versus gameplay identity. |
| G17 | C04 | launch | Canonical card data and reconciliation | Resolve collector collisions, stats/text conflicts and effect mapping; approval state per card; held proposals unavailable. Existing 162 support concepts are not automatic playable cards. |
| G18 | P01 | launch | Restoration pipeline | Exact emblems top-left on strains, centered on Environment, none on Magic/Trap; native resolution and original aspect; only approved masks changed; visual inspection and pixel-diff checks. |
| G19 | P04 | launch | Physical card production | 2.5×3.5 inch trim, 3×3 US Letter, 100% scale, lossless proof, separate bleed masters, back alignment, physical print inspection; digital/print stats identical. |
| G20 | P04 | launch | Physical play kit | Print-ready starter lists, quick-reference rules, playmat zones, LP and stat counters, dice guide and universal back. Packaging and collector finishes optional after approval. |
| G21 | W01 | launch | Asset delivery pipeline | Immutable PNG originals and hashes, verified digital thumbnails/WebP, predictable missing-art fallback, no broken paths, optimized loading; approved assets only. |
| G22 | R02 | launch | Release manifest and qualification | One versioned immutable rules/catalog/edition manifest; all launch cards implemented, legal, balanced, art and credits approved; hold unresolved entries; exact-head checks and owner acceptance. |
| G23 | C02 | next | Breeder administration | Submission, review, rights/evidence fields, edits with audit trail, approval workflow; do not publish unreviewed claims. |
| G24 | P01 | next | Card creation and restoration studio | Batch import, identity mapping, editable localized overlays, approved emblem selection, compare original/proof, validate data and export; protect original pixels. |
| G25 | W01 | next | Dynamic arenas and sound | Reuse verified landscapes; responsive neutral plus seven themes; optional reduced-motion, muted audio, licensed assets; no visual interruption of game state. |
| G26 | D01 | next | Progression and player history | Non-purchase starter unlocks, achievements, cosmetics, match statistics and idempotent rewards; owner-approved economy before implementation. |
| G27 | N02 | next | Casual matchmaking and replay viewer | Queue, fair matching, privacy-safe replays, reconnect and moderation; public replays redact private data. |
| G28 | R04 | later | Ranked play, tournaments and expansions | Only after human balance and security qualification; seasons, rankings, breeder challenges and approval-controlled card sets. |
| G29 | E03 | decision | Costs and fusion | Decide whether to introduce costs or a fusion mechanic; neither is an approved baseline rule. Document examples and balance impact before code changes. |
| G30 | E03 | decision | Reaction and unresolved rules | Owner decision on Bubble Shield damage, replacement at full field, position changes, priority outside attack/deployment, pressure stacking and competitive Ascension eligibility. Keep existing provisional behavior until approved. |

## Partial implementation evidence

- #26 (C01), b424bfd795e37b1da64ac3edf54b3778888bd1a9: master roster built; 194 selectable, 414 appearances; no release approval.
- #30 (E04), a98f91381ff91c94998f8ae64eaaa69e5897da65: 7 starter decks; 392 simulated games; eight reported checks passed.
- #31 (W03), e54c317a8e330f0ede4c08a91f4be4cd1a012874: starter selection; 49 ordered pair initializations; eight reported checks passed.
- #32 (E04), 199821d9f727dddbb37ba2f81e8f3dd682b3fe96: 7 full practice duels, 1041 commands; seven reported checks passed.
- #33 (W02), 766b8755333f16b0cdcd6691ea6403cc73eb76b1: browser practice prototype and HTTP regression code; CI/device qualification pending.

No release gate is closed. Existing PRs remain subject to review and ordered integration.
