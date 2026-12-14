# Starter deck selector — local preview

Refs #28 W03 input; depends on PR #30. Seven fixed decks, two independent seat selections, exact canonical emblem paths, full deck list with quantities and strain stats. Only explicit Start selected match starts a new game; selection alone never resets a running duel. Existing custom editor and legacy modes remain available. This is hot-seat, not secure online play or account ownership.

Build: `node scripts/build-artwork-preview.mjs /path/to/verified/asset-pack`. Open dist/artwork-preview/index.html locally. Builder still requires all declared art files and validates their hashes; no substitute assets. Test: `node --test packages/catalog/starter-selection.test.mjs`.

Integrated engine screening: 49 ordered pairs initialized with legal 30-card decks, seven opening cards and 23 remaining cards per seat; invalid selection atomic, copies isolated, DOM fixture checked click behavior and original emblem path; derived scripts syntax-compiled. Browser/device and full asset build not verified in this pass. No rules/catalog changes, no production deployment.
