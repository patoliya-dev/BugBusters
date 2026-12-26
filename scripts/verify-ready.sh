#!/usr/bin/env bash
. "$(dirname "$0")/_lib.sh"
need_key "$@"

fail=0
log=$(mktemp)
trap 'rm -f "$log"' EXIT
bad() { echo "FAIL $*"; fail=1; }

branch=$(git branch --show-current)
if [[ $branch == "$KEY" ]]; then echo "PASS branch"; else bad "branch: on '$branch', expected '$KEY'"; fi

scripts/test.sh || fail=1

change=
for d in openspec/changes/"${KEY,,}"{,-*}; do [[ -d $d ]] && change=$d; done
if [[ -z $change ]]; then echo "INFO no active openspec change for ${KEY,,}"
elif openspec validate "$(basename "$change")" --type change --strict --no-interactive >"$log" 2>&1; then echo "PASS openspec"
else bad openspec; tail -n 15 "$log" | cut -c1-300; fi

files=$(git -c core.quotepath=off diff --cached --name-only --diff-filter=d; git -c core.quotepath=off ls-files -o --exclude-standard)
junk=$(grep -E '(^|/)(node_modules|\.next|tmp|coverage)/|(^|/)\.env[^/]*$|\.(pem|log|tmp|bak|swp|orig|rej)$|~$|(^|/)\.DS_Store$' <<<"$files" | grep -vE '(^|/)\.env\.example$' || true)
secrets=$(git diff --cached --name-only --diff-filter=d -G'ATATT[A-Za-z0-9_=-]{20,}|BEGIN [A-Z ]*PRIVATE KEY')
if [[ -z $junk$secrets ]]; then echo "PASS files"; else bad "files:" $junk $secrets; fi

echo "INFO staged=$(git diff --cached --name-only | wc -l) unstaged=$(git diff --name-only | wc -l) untracked=$(git ls-files -o --exclude-standard | wc -l)"
if ((fail)); then echo "RESULT: FAIL"; else echo "RESULT: PASS"; fi
exit $fail
