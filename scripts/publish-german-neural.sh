#!/usr/bin/env bash
set -euo pipefail
out="$1"; target="$RUNNER_TEMP/german-publish"
git config user.name "WortWeg Audio Builder"
git config user.email "github-actions[bot]@users.noreply.github.com"
if git ls-remote --exit-code --heads origin german-neural-audio >/dev/null; then
 git fetch origin german-neural-audio
 git worktree add --detach "$target" FETCH_HEAD
else
 git worktree add --detach "$target" HEAD
 git -C "$target" switch --orphan german-neural-audio
fi
if [[ -f "$target/manifest-v1.json" ]] && python3 -c 'import json,sys; old,new=[json.load(open(p)) for p in sys.argv[1:]];sys.exit(0 if not old.get("sample") and new.get("sample") else 1)' "$target/manifest-v1.json" "$out/manifest-v1.json"; then exit 0; fi
cp "$out/"* "$target/"
cd "$target"
git add -- manifest-v1.json failures-v1.json README.md pack-*.bin
if git diff --cached --quiet; then echo unchanged; else git commit -m 'Publish German neural speech'; git push origin HEAD:refs/heads/german-neural-audio; fi
