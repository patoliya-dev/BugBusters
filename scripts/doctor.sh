#!/usr/bin/env bash
. "$(dirname "$0")/_lib.sh"

fail=0
check() { local name=$1; shift; if "$@" >/dev/null 2>&1; then echo "PASS $name"; else echo "FAIL $name"; fail=1; fi; }

check "node >= 22.20" node -e 'const [a, b] = process.versions.node.split(".").map(Number); process.exit(a > 22 || (a === 22 && b >= 20) ? 0 : 1)'
check "openspec CLI" command -v openspec
check "jira login" jira /rest/api/3/myself
check ".env not tracked" test -z "$(git ls-files .env)"
for f in .mcp.json .env.example openspec projects .claude/agents/{analyst,developer,tester,reviewer}.md .claude/skills/{build-ticket,coding-standards}/SKILL.md; do
  check "$f committed" test -n "$(git ls-files "$f")"
done
exit $fail
