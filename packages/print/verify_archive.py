"""Verify recovered print recipes without executing historical code."""
import ast
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent / "legacy-recipes"
manifest = json.loads((ROOT / "manifest.json").read_text())
files = manifest["files"]
expected = {row["path"] for row in files}
actual = {p.relative_to(ROOT).as_posix() for p in ROOT.rglob("*") if p.is_file()}
assert len(files) == len(expected) == 52, "Unexpected archive count"
assert actual == expected | {"README.md", "manifest.json"}, "Unexpected archive contents"
scripts = 0
for row in files:
    path = ROOT / row["path"]
    data = path.read_bytes()
    assert len(data) == row["size"], row["path"]
    assert hashlib.sha256(data).hexdigest() == row["sha256"], row["path"]
    assert hashlib.sha1(f"blob {len(data)}\0".encode() + data).hexdigest() == row["git_blob"], row["path"]
    if path.suffix == ".py":
        ast.parse(data, filename=str(path))
        scripts += 1
    elif path.suffix == ".json":
        json.loads(data)
assert scripts == 25
print(f"Verified {len(files)} original files, including {scripts} Python recipes (syntax only).")
