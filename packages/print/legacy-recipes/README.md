# Historical production recipes — not runtime code

These folders preserve the original recovered scripts and associated metadata, with no source edits. Folder names match their source artifact names. See `manifest.json` for file hashes and `../verify_archive.py` for integrity checks. Do not run unmodified recipes as a portable pipeline: many reference historical /mnt/data files, the original source ZIP, Noto/DejaVu fonts, external artwork, or generated PDFs. They may write outputs beside themselves. The original dependencies include Pillow, NumPy, ReportLab and PyMuPDF. These are source references for an eventual manifest-driven renderer, not a replacement for the frozen gameplay engine.

- `Genetic_Wars_Foundational_Print/`: shared drawing helpers and seven base Environment proofs.
- `Genetic_Wars_Duo_008/` through `Genetic_Wars_Duo_028/`: one exact recipe and proof QA record for each of 21 Duo cards.
- `Genetic_Wars_Compact_Print/`: shared-cut-line PDF imposition and QA.
- `gw_size_proof/`: initial exact-size review sheet.
- `Genetic_Wars_Reference_Models/`: strain and Environment reference composition, recovered from the reference ZIP.

Do not confuse 600 PPI export geometry with final artwork approval or actual printer acceptance. The proof records are retained as historical evidence; no new release status is assigned.
