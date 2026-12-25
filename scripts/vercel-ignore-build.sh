#!/usr/bin/env bash
# Vercel Ignored Build Step. Exit 0 skips the deployment; exit 1 builds it.
# Each deployment stores a full copy of dist/ (~62 MB) against the Hobby
# 10 GB Deployment Storage limit, so a commit that cannot change the built
# site should not spend one. Build unless EVERY changed file is markdown,
# docs, CI config or a test. Any doubt (no history, empty diff) builds.
set -uo pipefail

current="${VERCEL_GIT_COMMIT_SHA:-HEAD}"
previous="${VERCEL_GIT_PREVIOUS_SHA:-}"

base=""
if [ -n "$previous" ] && git cat-file -e "${previous}^{commit}" 2>/dev/null; then
  base="$previous"
elif git rev-parse --verify -q "${current}^" >/dev/null 2>&1; then
  base="${current}^"
fi

changed=""
if [ -n "$base" ]; then
  changed="$(git diff --name-only "$base" "$current" 2>/dev/null)" || changed=""
fi
if [ -z "$changed" ]; then
  echo "iterra: no commit diff to check — building."
  exit 1
fi

while IFS= read -r file; do
  case "$file" in
    *.md|docs/*|.github/*|*.test.ts|*.test.tsx|*.test.mjs|*.test.cjs) ;;
    *)
      echo "iterra: $file changed — building."
      exit 1
      ;;
  esac
done <<< "$changed"

echo "iterra: docs/tests only — skipping this deployment."
exit 0
