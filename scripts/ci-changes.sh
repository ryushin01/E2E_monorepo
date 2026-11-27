#!/usr/bin/env bash
# CI 경로 필터: 기준 커밋(BASE, PR이면 대상 브랜치, push면 이전 커밋)과 HEAD 사이에 문서 밖 변경이 있으면 code=true.
# 문서(*.md, docs/)만 바뀌면 code=false로 나머지 단계를 건너뜀. affected 기준(base)도 함께 냄.
set -euo pipefail
git config --global --add safe.directory "$PWD" >/dev/null 2>&1 || true
base="${BASE:-}"
if [ -z "$base" ] || ! git cat-file -e "${base}^{commit}" 2>/dev/null; then
  base="$(git rev-list --max-parents=0 HEAD | tail -1)"
fi
base="$(git merge-base "$base" HEAD)"
if git diff --name-only "$base" HEAD | grep -qvE '(\.md$|^docs/|^LICENSE$)'; then code=true; else code=false; fi
echo "base=$base" >> "$GITHUB_OUTPUT"
echo "code=$code" >> "$GITHUB_OUTPUT"
echo "기준 $base, 코드 변경: $code"
