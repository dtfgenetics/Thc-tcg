# Existing artwork integration (local prototype)
Refs #7. This read-only bridge imports 21 existing strain art derivatives by exact stable engine ID; 141–143 are held preview cards, not deck entries. All seven original emblem PNGs are required and checksum-verified. The art-only derivatives do not carry printed stats, text or breeder labels. Existing runtime values remain authoritative for play; latest roster supplies documented display pedigree and breeder fields. No unsupported lineage, purchasing or release claims. Current image crops are review art, not print masters. No online multiplayer or deployment.

## Build
Unpack the associated artwork asset ZIP into a separate directory. Run from this repository:
```sh
node --test packages/catalog/artwork.test.mjs
node scripts/build-artwork-preview.mjs /absolute/path/to/unpacked-pack
```
Open dist/artwork-preview/index.html in a browser for the existing local hot-seat game. Images appear in the visible hand, revealed field and strain gallery. Concealed cards do not render art. The original Environment assets are used on all canonical Environment cards. Never distribute as a release. The build fails if a source file or asset hash changed, or if frozen UI anchors changed. Move an older output directory aside before rebuilding.

## Held data
141 and 142/143 remain out of the runtime. 142 Forest is a visual request; its final dual-type configuration and breeder edition require reconciliation. 143 incorporates the latest user-accepted Buddha proof (2100/2200, Sacred Fumes, Earth/Gas) with Alwaysweet as breeder and the supplied parent lineage. The earlier intake design (1900/2100, Sweet Relief) is preserved in the source roster for audit. The F1 label is the accepted proof label, not independent verification of backcross generation. Runtime balance and engine mapping still require explicit approval. 007, 009 and 020 display runtime provisional combat values instead of earlier printed stats.

The binary asset pack is provided separately; this PR does not claim to upload those bytes. Do not mark assets present until hashes are verified in the target build. All new paths are additive; the frozen vendor baseline is unchanged.
