# Artwork handoff
The seven exact original emblem PNGs now come from the frozen Genesis baseline, not a duplicate asset pack. The existing 24 review derivatives remain separate until imported with the verified pack.

Run from repository root:
```sh
node scripts/import-artwork-assets.mjs /absolute/path/to/unpacked-artwork-pack
node scripts/build-artwork-preview.mjs .
```
The importer validates all asset hashes before writing and refuses conflicting existing editions. It never copies over or regenerates the seven original emblems. The resulting assets/artwork directory can be committed in a reviewed asset-only PR. No new artwork is marked approved by this process. A successful build still needs real browser and complete-match qualification.

See catalog/missing-artwork-queue.json for missing mappings, with first priority given to the 13 newly implemented support effects. Do not regenerate existing art merely because it is not yet mapped; inspect the available original image files first.
