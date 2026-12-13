# Genetic Wars: independent online TCG migration
Status: staged foundation, not production. Destination dtfgenetics/Thc-tcg. Keep existing THC games and seed purchasing unchanged.
## Baseline
Imported exact Genesis 1.6 source tree from bundle HEAD 58f115a3913d4485c37f951dc73d8adfa9276d3d and seven original PNGs into a versioned baseline. Local tests: 39 regressions, 1570 environment scenarios, 137 mappings, 13 abilities, 398 seeded matches, 3 renderer tests, build passed. 140 registered strains, 3 held; prototypes are not released. Reconcile artwork, breeder credit, collector/engine IDs and balance without silently changing them. The complete frozen source tree now resides at vendor/genesis-1.6; its original tree hash is 571d931be5b3f656e1d1abcd909bfa75a78ddf06.
## Target structure
- apps/web: responsive board, lobby, collection, deck builder, rulebook, card browser and match history.
- apps/server: authenticated HTTP and WebSocket events; authoritative command validation, priority, clocks, reconnect and recovery.
- packages/engine: deterministic state reducer, injected RNG, turns, combat, abilities, modifiers, responses, deck validation, private views and replay. Extract existing engine incrementally, no duplicate rules implementations.
- packages/protocol: versioned commands/events and schemas, redaction, client/server contract.
- packages/catalog: gameplay IDs, editions, effect definitions, approval manifests, versioned releases; isolate provisional records.
- packages/print: exact original emblems, 2.5 x 3.5 inch cards, 3x3 Letter sheets, print preflight.
- assets/environment: seven immutable original files; art editions have separate hashes.
- db/migrations: PostgreSQL profiles, card definitions/editions, releases, inventory ledger, decks, matches, participants, commands/events, snapshots, rewards and audit logs.
- tests: unit, integration, replays, malicious-client, load, browser/mobile, print acceptance.
## Milestones
1. Exact source import completed; verify the subtree and regression suite; reconcile local and remote registers and approved artwork. Keep alpha isolated until parity.
2. Extract engine and protocol; inject server-controlled seeded RNG; complete response windows and effect parity; lock rule/catalog version per match. Hide all private card data in responses, events and logs.
3. Authentication and transactional inventory/deck API; ownership and copy-limit checks; free starter decks; idempotent rewards. No purchasing or unverified physical seed ownership bonuses.
4. Private rooms, invitation, matchmaking, ordered commands with version and idempotency keys, durable events/snapshots, reconnect, timeout/forfeit, atomic match settlement.
5. Responsive UI, action/response prompts, collection filters, deck editor, match history, replay; AI practice with same engine.
6. Staging with isolated DB, 2-device full match, restart/reconnect, concurrency/cheat tests, hidden-information audit, load tests and print approval.
7. Production game service and static web app on a dedicated game subdomain/route; TLS, monitoring, backups, rate limits, rollback; THC site links only after acceptance.
## Rules
30-card decks, 10000 LP, 7 initial cards, 1 draw per turn; 3 active strains; no opening attack by first player. Preserve battle, positions, flip, Ascension, shared Environment, Chimera matching, equipment/pressure and timing rules. Server owns RNG and state. Competitive Ascension eligibility requires an approved fair online policy.
## Release gate
Exact commit tests green; approved release manifest; full 2-device PvP match and reconnect; no hidden-info leak; inventory consistency; mobile/browser acceptance; rollback rehearsed; no critical vulnerabilities. Prototype simulations are not competitive approval. Third-party attribution and art rights require review.
