# Magic and Trap sheet intake — 2026-12-13

Catalog/print lane, tracked by #7. Owner submitted five nine-card sheets. This folder preserves the 45 candidate records (30 Magic, 15 Trap), printed effects, crop coordinates and SHA-256 hashes. This is not a runtime registry, an approved print master, or release approval.

## Asset transfer status
The original five JPGs and 45 PNG review crops are in the supplied intake archive, but **are not yet in Git**. The manifest paths are relative to this directory. Do not treat the paths as available until the files are imported and their hashes match. Keep original sheets and derivatives unchanged; do not regenerate the artwork. Run `python3 verify_assets.py` here after import. The verifier fails when any file is absent or mismatched.

## Identity and rules holds
- Hybrid Graft printed ID appears to be MAG-051, colliding with Canopy Shield. MAG-031 is a candidate only.
- Existing Genesis card E01 Resin Armor is Equipment (+400 DEF attached); submitted MAG-056 is a temporary +500 DEF Magic. Do not overwrite E01 or assign its gameplay ID.
- Solar, Sun, Fungal, Hybrid, level thresholds, timing and fusion semantics require reconciliation with the seven canonical environments and authoritative engine.
- Retain printed rules without silent changes. New gameplay IDs and release eligibility require approval and tests.

No runtime, canonical rules, legacy baseline, or published catalog changed. Rollback: revert this intake-only commit.
