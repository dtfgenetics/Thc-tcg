#!/usr/bin/env bash
# Import a frozen, exact legacy tree; never modify current application files.
set -euo pipefail
if [[ $# -ne 1 ]]; then echo "Usage: bash scripts/import-genesis-baseline.sh /path/to/bundle" >&2; exit 2; fi
root="$(git rev-parse --show-toplevel)"
cd "$root"
bundle="$(realpath "$1")"
expected="babac3f98c27d9b3300fca8e8146e6948844907649f723a4009e55a6ccbfe7da"
commit="58f115a3913d4485c37f951dc73d8adfa9276d3d"
tree="571d931be5b3f656e1d1abcd909bfa75a78ddf06"
dest="vendor/genesis-1.6"
# Fail closed if there is local work or an existing destination.
[[ -z "$(git status --porcelain)" ]] || { echo "Clean worktree required" >&2; exit 1; }
[[ ! -e "$dest" && ! -L "$dest" && ! -L vendor ]] || { echo "Destination already exists or is a symlink" >&2; exit 1; }
actual="$(sha256sum "$bundle" | cut -d' ' -f1)"
[[ "$actual" == "$expected" ]] || { echo "Bundle checksum mismatch" >&2; exit 1; }
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
git clone --quiet --no-checkout "$bundle" "$tmp/source"
git -C "$tmp/source" cat-file -e "$commit^{commit}"
[[ "$(git -C "$tmp/source" rev-parse "$commit^{tree}")" == "$tree" ]] || { echo "Source tree mismatch" >&2; exit 1; }
mkdir -p "$tmp/snapshot"
git -C "$tmp/source" archive "$commit" | tar -x -C "$tmp/snapshot"
# Stage in one isolated directory; compare the resulting Git subtree with the original.
mkdir -p vendor
mv "$tmp/snapshot" "$dest"
git add -f -- "$dest"
staged="$(git write-tree)"
[[ "$(git rev-parse "$staged:$dest")" == "$tree" ]] || { echo "Staged subtree mismatch; inspect and do not commit" >&2; exit 1; }
echo "Verified exact staged Genesis tree: $tree"
echo "Review and run checks before committing. No push or release was performed."
