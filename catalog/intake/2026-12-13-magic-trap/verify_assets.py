"""Verify the submitted sheet and crop bytes against the intake manifest."""
import hashlib
import json
from pathlib import Path

root = Path(__file__).resolve().parent
manifest = json.loads((root / "manifest.json").read_text(encoding="utf-8"))
entries = [(s["path"], s["sha256"]) for s in manifest["originalSheets"]]
entries += [(c["artwork"], c["artworkSha256"]) for c in manifest["cards"]]
assert len(entries) == 50 and len({p for p, _ in entries}) == 50
bad = []
for rel, expected in entries:
    path = root / rel
    if not path.is_file():
        bad.append(f"missing: {rel}")
    elif hashlib.sha256(path.read_bytes()).hexdigest() != expected:
        bad.append(f"hash mismatch: {rel}")
if bad:
    raise SystemExit("\n".join(bad))
print("Verified all 50 original sheets and card crops.")
