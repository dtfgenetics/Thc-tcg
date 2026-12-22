# Submitted artwork intake — 2026-12-13 (issue #7)
43 original numbered user files: 26 nine-card sheets, one two-card reference, seven single card proofs, seven original emblem files and two non-gameplay design references. 42 distinct file hashes, 243 card appearances (123 strain, 66 magic, 53 trap, one Environment). Multiple appearances are intentionally preserved. The source TSV retains observed printed IDs, not canonical collector IDs. Question mark means unclear printed ID. The source JPEGs are low-resolution proofs, not 600 PPI masters. Neither visual approval nor presence in this inventory grants playable or released status.

The original binaries and extracted gallery are prepared separately; this commit does NOT contain them. Keep the two general reference photos out of the public playable game. Original emblems already belong to the frozen Genesis baseline; do not change them. Extract the supplied asset package at the repository root (review folder: assets/intake/submitted-20261213), then run:

    node scripts/verify-submitted-intake.mjs assets/intake/submitted-20261213
    node scripts/verify-submitted-intake.mjs assets/intake/submitted-20261213 catalog/submitted-link-candidates.json

Review the local index.html in that directory. Only promote art after reconciling canonical game ID, stats, breeder, pedigree, types, ability text, layout and balance. Candidate matches never authorize deck admission. Preserve source files, duplicates, alternate variants and checksums. No changes to the frozen vendor snapshot or runtime. Missing Magic 006–010 and Trap 005–008 are still outstanding in this submitted set. Combustion Surge and Root Network share printed MAG-018; Sugar Rush has two IDs. No automatic renumbering or merging. Remaining tasks: exact effect transcription and implementation, explicit owner-approved edition links, binary transfer, higher resolution masters and public release tests.

Rollback: revert this PR; no runtime mutation.
