#!/usr/bin/env bash
set -euo pipefail
out="$1"
git config user.name "WortWeg Neural Audio Builder"
git config user.email "github-actions[bot]@users.noreply.github.com"
target="$RUNNER_TEMP/daily-neural-publish"
if git ls-remote --exit-code --heads origin daily-myanmar-neural-audio >/dev/null; then
  git fetch origin daily-myanmar-neural-audio
  git worktree add --detach "$target" FETCH_HEAD
else
  git worktree add --detach "$target" HEAD
  git -C "$target" switch --orphan daily-myanmar-neural-audio
fi
# Never replace a complete release with a preview.
if [[ -f "$target/manifest-v1.json" ]] && python3 -c 'import json,sys; old,new=[json.load(open(p)) for p in sys.argv[1:]];sys.exit(0 if not old.get("sample") and new.get("sample") else 1)' "$target/manifest-v1.json" "$out/manifest-v1.json"; then
  echo "Retaining existing complete release"; exit 0
fi
cp "$out/"* "$target/"
cd "$target"
git add -- manifest-v1.json failures-v1.json README.md NARA-LICENSE.txt NARA-NOTICE.txt pack-*.bin
if git diff --cached --quiet; then echo 'Audio unchanged'; else git commit -m 'Publish Nara neural daily sentence speech'; git push origin HEAD:refs/heads/daily-myanmar-neural-audio; fi
