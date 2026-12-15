# Integrated local beta candidate (#28 R01)

This branch combines exact source heads #37 (including #30/#32/#33), #31, #34, #35, #36, #21, #25 and #29 on the current main snapshot. All individual PR checks passed before assembly. The original vendor tree is unchanged. Two older branches omitted the newer Environment register and its test; both files are preserved. One overlapping preview builder combines starter selection and archived sheet gallery. Original image bytes are reused by existing Git blob SHA, not regenerated. Expected: 26 mapped review images (22 strains including S209, four Environments), ten archived sheets, seven original emblems. Held 141/142 proofs stay archival. No card approved for public release. The new HTTP smoke tests check exact SHA-256 across actual served images and emblems. Integrated CI also runs engine/catalog/server suites and builds the local hot-seat preview.

## Local use

Node 22, from this branch: `node scripts/play-practice-web.mjs`. Open the printed loopback URL in a browser. This is a local AI practice application, not a public or persistent server. To generate a separate hot-seat review page: `node scripts/build-artwork-preview.mjs .` (fresh output directory required). See `dist/artwork-preview/index.html`. It is not an authoritative online client. PostgreSQL and match codec are foundation modules only; they are not connected to practice or HTTP match storage.

Remaining: formal owner approvals, rules and artwork reconciliation, actual device/print inspection, persistent authenticated multiplayer, staging/release gates. Do not merge or deploy as production without coordinator approval. Exact source references in beta-integration.json. Roll back by abandoning the isolated candidate branch; source branches unchanged.
