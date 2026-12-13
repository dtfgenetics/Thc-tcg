# Genetic Wars: visual reference models

Use the two PNGs as placement and branding references, not as released card art. Use the existing Genesis 1.3 master register for gameplay values and IDs. The included reference_contract.json lists Environment records and exact source hashes. The seven PNG emblems are canonical. Never ask a generative model to redraw these emblems or card text. Generate standalone landscape or character art, then composite the correct PNG and programmatically render the text.

- Environment: THC only at top; title and category; exact original emblem centered in the artwork region; explicit bonus and eligibility; footer GENETIC WARS TCG; collector number at lower right. No breeder credit on generic environments.
- Strain: THC only at top; exact original emblem upper left; name/generation/character; distinct fantasy creature and plant illustration; lineage; red ATK and blue DEF; one signature ability; DTF breeder credit centered above GENETIC WARS TCG; collector number lower right.
- Duo Environment: two original emblems side by side in center; separate bonus per type; use latest register, not earlier conflicting proposals.
- Chimera Strain: two original emblems upper left, no substitute symbols; no new type. Fit header text without overlap.
- No Seed Man, rarity, expanded THC wording or printed Ascension mechanic.
- Export single 5:7 images; no collage. Verify source SHA-256, all text, collector ID, dimensions, no clipping, 300+ effective PPI.

Run `python build_reference.py` with Pillow and the system Noto Serif Display / DejaVu fonts to reproduce the two reference models from included inputs. The artwork and borders are reused from earlier generated drafts; the cleaner typography and panels are reference design choices pending approval. No repository or gameplay release is claimed.
