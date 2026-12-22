# Genetic Wars TCG — Genesis
Independent digital and printable trading card game. This repository is the sole destination for future Genetic Wars development, not the existing THC site or Strain Showdown engine. No seed purchasing.

## Start here
- [Developer handover](docs/DEVELOPER_HANDOVER.md): what exists, why, limitations, first tasks.
- [Architecture decision 001](docs/architecture/001-online-tcg.md): target client/server, engine, protocol, storage and release gates.
- [Migration plan](docs/MIGRATION.md): staged source and product integration.
- [Project charter](docs/genetic-wars/project-charter.md): historical product and content decisions.
- [Contribution rules](CONTRIBUTING.md) and [agent instructions](AGENTS.md).
- [Artwork and print audit](catalog/card-release-audit-20261213.json): candidates are not released.
- [Print production tools](packages/print/README.md): archived 600 PPI production recipes and proof metadata.
- [Exact baseline recovery](docs/GENESIS_BASELINE.md): local bundle provenance and import instructions.

## Run the code that actually exists
Use Node.js 22 and Git. No npm install is needed for these dependency-free tests.

    node --test games/genetic-wars/test/*.test.mjs packages/protocol/commands.test.mjs

The catalog and command validation modules are implemented. The complete original Genesis 1.6 source is preserved in [vendor/genesis-1.6](vendor/genesis-1.6/README.md), including all 46 tracked files, seven exact emblem PNGs, SQLite catalog, renderer, build and original regression tools. See [baseline verification](docs/GENESIS_BASELINE.md). Run the repository qualification with `node --test packages/engine/runtime-import.test.mjs` and the baseline build with `cd vendor/genesis-1.6 && npm run check`. The authoritative duel server, PostgreSQL schema, account/collection UI and live multiplayer are not implemented. Do not expose the legacy browser prototype as a secure online server.

## Product target
Two players, 10,000 LP, 30-card decks, 7 starting cards, at most 3 active strains, one normal deployment, shared Environment, Magic/Equipment, Trap/Pressure, and Ascension. Seven canonical environment types; the Genesis 1.6 prototype has 140 registered strains (137 executable prototypes, 3 held), 7 foundational and 21 Duo Environments. Balance, attribution, effect wording and release approval are distinct from executable prototype status.

The next milestone is an authoritative engine adapter and a private two-client duel. No public game links until the release gate passes.
