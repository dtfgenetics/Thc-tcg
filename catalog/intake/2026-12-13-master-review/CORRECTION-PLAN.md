# Breeder and environment reconciliation plan

1. Preserve all original artwork and per-sheet slot IDs; import binary images and verify SHA-256 before any release. No automatic artwork generation or replacement.
2. Separate gameplay ID, collector ID, edition ID, source strain, generation, original breeder, source supplier, generation producer, collaborator, and art publisher. Unknown is a valid value. A DTF card footer does not prove DTF bred an original or made an F2/S1. Separate ancestral cross from immediate generation parents.
3. Apply owner-confirmed lineage and credits in review records; verify outside breeder claims against primary breeder history, with dated sources. Exact seed/clone provenance needs owner records even if public cultivar origins are known. No unverified breeder logos or claims of collaboration.
4. Lock seven types: TYPE-01 Tropical, TYPE-02 Berry, TYPE-03 Sweet, TYPE-04 Gas, TYPE-05 Frost, TYPE-06 Earth, TYPE-07 Forest. All are fantasy gameplay affiliations, not scientifically measured terpene profiles. Retain current engine primary type until approval; secondary types are proposals. A Chimera matches any assigned environment; avoid duplicate bonus for matching same type and test explicit dual-type stacking per existing rules. Use exact original emblems in strain top-left, central on Environment cards; no environment emblem on Magic/Trap. Correct PROST/FHOST to Frost. Solar/Sun/Fungal/Sativa are not environment types; review trait filters separately. 
5. Reconcile collector collisions (002, 004, 006, 014, 016, 018, 024–032, 042–050, 143, 187, overlapping MAG/TRP ranges), keep alternate editions and preserve printed numbers. Do not automatically mint IDs or reuse a legacy gameplay ID for an unverified generation.
6. Reconcile stats and effects (Blue Cali Glue 2400/2800 DEF, Mighty Mango 2400/2800 ATK, Zestberry 2400/2600 ATK, Blue Bubblegum variants). Keep legacy baseline frozen; hold alternative rules for playtest approval.
7. Run catalog schema, uniqueness, source evidence, exact-emblem hash, matching environment, duration, reaction and balance tests. Only released versions may enter competitive decks; separate playtest approval from final artwork and print release.

## Owner-confirmed and source-checked correction notes
| Card | Attribution | Pedigree / provenance | Game type retained or proposed | Action |
| --- | --- | --- | --- | --- |
| 6 Thousand Dollar Snake | DTF Genetics | Blue Mango F3 × Cali Orange | tropical | Retain baseline S01 Tropical until owner approves secondary type; latest Gas/Earth contradicts baseline. |
| Blue Cali Glue | DTF Genetics | Cali Glue × Blueberry Butcher; Cali Glue = Cali Orange × Gorilla Glue #4 (Nirvana source) | gas | S02 legacy 1600/2400; 2800 DEF alternative held. Berry secondary proposal, not approved. |
| Berry Blue | DTF Genetics | Berry Blue F1 × Berry Blue F1 parent IDs to confirm; legacy pedigree Blueberry Butcher × Blueberry Butcher requires reconciliation | berry | Frost secondary candidate. |
| Zestberry | DTF Genetics | Blue Mango F2 × Cali Orange | tropical | Legacy S07 2400/1600, new 2600/1600; Sweet secondary candidate. |
| Blue Frequency | DTF Genetics | Frequency Shift (Irie Genetics) × Blueberry Butcher | berry | Frost secondary candidate. |
| Mighty Mango | DTF Genetics | Blue Mango F2 × Somango XXL (Nirvana) | tropical | F1 BX1; legacy 2400/1600 vs 2800/1600; Berry secondary candidate. |
| Mango Bubbles | DTF Genetics | Blue Bubblegum F1 (mother) × Blue Mango F2 (father) | sweet | Tropical secondary candidate. |
| Northern Lights Auto | DTF edition; source breeder unverified | Exact auto parent stock unverified | frost | Forest secondary candidate. |
| Blue Bubblegum F1 | DTF Genetics | Bubblelicious (Nirvana) × Blueberry Butcher | sweet | Legacy S03 1700/2100 vs new 2200/2000. Berry secondary candidate. |
| Blue Bubblegum F2 | DTF Genetics | Blue Bubblegum F1 × Blue Bubblegum F1 | sweet | Exact parent IDs confirm; legacy S25 2000/2000 vs new 2100/2100. Berry secondary candidate. |
| Rainbow Bubblegum F1 | AMFIBEON × DTF Genetics | Blue Bubblegum F1 × Rainbow Belts F1 | sweet | Restore collaboration; Tropical secondary candidate; stat conflict. |
| Green Poison F2 | DTF edition; source breeder to verify | Exact parent IDs unverified | gas | Owner record F2 Fem, not Reg. Earth secondary candidate. |
| Blue Widow F1 | DTF edition; parent stock unverified | Exact parent IDs unverified; printed Blueberry × White Widow is a claim | gas | Owner record F1 Fem; old Gas vs printed Frost/Earth hold. |
| Blue Dream Auto F2 | DTF edition; original auto source unverified | Exact parent IDs unverified | berry | Frost secondary candidate. |
| Original Haze IBL S1 | DTF edition; original source unverified | S1 of selected Original Haze IBL parent; parent ID unverified | forest | Owner record S1 Fem. Gas secondary candidate. |
| Agent Orange S1 | DTF edition; original breeder unverified, acquired growshop clone | S1 of acquired clone; ancestral printed claim not verified | tropical | S1 Fem; Gas secondary candidate. |
| Cali Orange F2 | DTF edition; Nirvana Seeds source | Exact F1 parent IDs unverified | tropical | Owner record F2 Fem, not Reg. Earth secondary candidate. |
| AK-47 F2 | Serious Seeds (original line); F2 producer unverified | — | earth | Printed DTF producer not established. Original ancestry source https://www.seriousseeds.com/cannabis-seeds/ak-47?page=1 |
| Super Lemon Haze F2 | Green House Seed Co. (original line); F2 producer unverified | — | tropical | Original release Lemon Skunk × Super Silver Haze; printed reversed order is not proof of parental roles. F2 not verified. |
| Chocolope F2 | DNA Genetics (original line); F2 producer unverified | — | sweet | Original pedigree Chocolate Thai × Cannalope Haze per https://dnagenetics.com/classic-weed-strains/ |
| Jack Herer F1 | Sensi Seeds (original line); specific F1 producer unverified | — | forest | Original Sensi lineage history; specific parent order and DTF generation unverified. |
| White Rhino F2 | Original release attribution and F2 source to verify; Green House has a named release | — | frost | Printed pedigree is not evidence of exact F2 parent stock. |


Additional source checks: Archive lists Do-Si-Dos as OGKB × Face Off OG BX1 and Rainbow Belts as Zkittlez × Moonbow #75 (https://archiveseedbank.com/us/en/strain-library and https://archiveseedbank.com/us/en/strain-library?page=4); original Rainbow Belts listing is feminized, so the printed Reg designation needs specific provenance. DNA Genetics describes Chocolope and LA Confidential parentage and its Tangie release (https://dnagenetics.com/classic-weed-strains/). Sensi history identifies its original Jack Herer (https://sensiseeds.com/en/blog/40-years-sensi-seeds/). Public cultivar claims cannot authenticate the submitted generation.

## Remaining blockers
All 36 latest art binaries and earlier submitted artwork remain unverified in Git. The latest sheets are manual transcriptions with clear label typos normalized; no automatic promotion, no final breeder attribution for unverified source stock, no rules changes or engine changes. Verify full registry and source files before release.
