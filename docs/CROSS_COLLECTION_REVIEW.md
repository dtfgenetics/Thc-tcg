# Cross-collection review queue

Tracks #7. Companion to full-collection reconciliation, not a replacement of the canonical 140-card register.

Counts (source-specific appearance records, not unique cards):
- appearances: 414
- printedIdCollisionGroups: 59
- multipleIdNameGroups: 33
- expansionStrainAppearances: 90
- legacyCandidateMatches: 49
- statConflictAppearances: 43
- evidenceSubjects: 11

Review workflow: resolve distinct concepts sharing a printed collector number first; review same-name/different-number candidates separately, including F1/F2/S1 variants. No automatic merges or new gameplay IDs. Public original breeder evidence never verifies an undocumented clone, sex or generation. Preserve original art. Use canonical runtime type until a proposed new type is approved. No release or rules changes. All sources are pinned by Git blob in the JSON.

## Evidence updates
- **Do-Si-Dos** — Archive Seed Bank; OGKB × Face Off OG BX1. BX1 was omitted from printed lineage; original parentage is documented but clone identity is not. Evidence class: primary_breeder_record. Source: https://archiveseedbank.com/us/en/strains/do-si-dos
- **Dante's Inferno** — Clearwater Genetics × Tiki Madman; Oreoz × Devil Driver. Preserve collaboration; source describes the original line, not exact submitted clone. Evidence class: primary_breeder_record. Source: https://tikiseeds.com/product/devil-driver-fems/
- **Black Maple** — Bloom Seed Co.; Dulce de Uva × Sherbanger. Source documents #22 clone; do not silently rename the F1 card to #22 or verify its generation. Evidence class: primary_breeder_named_selection. Source: https://bloomseed.co/product/black-maple-22-clone/
- **Glitter Bomb** — Compound Genetics × NorCal IC Mag; Grape Gas #10 × OGKB Blueberry Headband (reported). Add collaborator; parental orientation and exact clone remain unverified. Evidence class: corroborated_secondary. Source: https://www.leafly.com/strains/glitter-bomb
- **Blue Lobster** — Chris Lynch (cross); Maine Trees (selection and naming); Apples & Bananas × Eye Candy (reported). Sources differ on Compound vs Cipher brand attribution; hold brand credit; do not imply joint breeding merely from selection. Evidence class: conflicting_secondary. Source: https://www.leafly.ca/news/strains-products/leafly-strain-of-the-year-2025-nominees
- **Moroccan Peaches** — Purple City Genetics (associated); ancestry held. Printed Spanish Moon × Lemon Tree unsupported by checked sources; conflicting reported pedigree, leave blank until primary evidence. Evidence class: conflicting_secondary. Source: https://www.purplecitygenetics.com/el-krem
- **Lantz** — Ridgeline Farms (documented association); ancestry held. Primary source lists Lantz but does not establish parentage or generation. Evidence class: primary_association_only. Source: https://ridgelinefarms.com/ridgeline-farms-highlighted-in-high-times/
- **AK-47** — Serious Seeds (original line); Colombian, Mexican, Thai and Afghan ancestry. Exact F2 producer and parent IDs unverified. Evidence class: primary_breeder_record. Source: https://www.seriousseeds.com/cannabis-seeds/ak-47
- **Chocolope** — DNA Genetics (original line); ancestry held. Original attribution supported; specific F2 producer and immediate parent IDs unverified. Evidence class: primary_breeder_record. Source: https://dnagenetics.com/classic-weed-strains/
- **Tangie** — DNA Genetics (named release); Skunk and old California citrus lineage. Do not infer exact parental direction or generation. Evidence class: primary_breeder_record. Source: https://dnagenetics.com/classic-weed-strains/
- **LA Confidential** — DNA Genetics (original line); ancestry held. Specific submitted F1 identity and exact immediate parents not verified. Evidence class: primary_breeder_record. Source: https://dnagenetics.com/classic-weed-strains/

Checks executed before commit: 414 appearances, 90 expansion strain appearances, collision groups have multiple members, all expansion records review-only. Full game CI and image integrity not qualified by this change.
