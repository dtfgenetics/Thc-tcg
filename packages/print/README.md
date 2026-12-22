# Print production tooling

The frozen original proof renderer and tests are at `../../vendor/genesis-1.6/render_card.py` and `test_render.py`. Seven original emblem PNGs live in that baseline; verify their registered SHA-256 hashes before use. New reusable tooling belongs in this package.

## Recovered production recipes

[legacy-recipes](legacy-recipes/README.md) preserves 25 original Python scripts and 27 related JSON/text records (52 exact recovered files). These are historical, separate from the frozen Genesis tree. They document the 600 PPI, 1500×2100 px, 2.5×3.5-inch card layout, 1650×2250 px bleed masters, environment compositions and compact US Letter export. They retain their original working-directory and asset dependencies and are not portable production commands yet.

Run `python packages/print/verify_archive.py` from repository root to verify bytes, Python syntax and JSON parsing without executing the historical scripts. Do not run them from application startup, use unapproved art as playable cards, or embed the archival assets and recipes in the public client. Generated PDF/PNG files and standalone source landscapes/templates are not included in this code-only migration. Build a portable manifest-driven renderer in this package, with explicit paths, approved art, and regression/print proof gates. No physical print acceptance or public card release is implied.

## Reusable vector geometry proofs

Issue #7, catalog/print lane. These are reusable vector geometry proofs, NOT approved ornate artwork or print-release masters. All fronts have transparent art regions and deliberately empty plaques. The back is a symmetrical concept, not approved branding. Keep artwork, typography, emblems, and frame independent. No gameplay changes.

Run `node --test packages/print/frame.test.mjs`. Review five templates at actual physical size. Manifest references the canonical emblem SHA-256 digests; the original binary files must be imported and verified independently. Next: actual ornamental frame art, exact PNG emblem placement, deterministic text fitting and commercial bleed output. Never replace approved assets with these vector drafts.
