#!/usr/bin/env bash
. "$(dirname "$0")/_lib.sh"
need_key "$@"

[[ ${2:-} =~ [^[:space:]] ]] || die "usage: commit-ticket.sh <TICKET_KEY> \"<MESSAGE>\""
git diff --cached --quiet && die "nothing staged"
[[ -z $(git diff --name-only; git ls-files -o --exclude-standard) ]] || die "unstaged or untracked files: stage, ignore or remove them so the tested code is what gets committed"

out=$(scripts/verify-ready.sh "$KEY") || { echo "$out"; die "not committed"; }
msg=${2#"$KEY"}; msg=${msg#:}; msg=${msg# }
git commit -q -m "$KEY: $msg"
sha=$(git rev-parse HEAD)
echo "committed $sha"

scripts/comment-jira.sh "$KEY" "$msg
Commit: $sha (branch $KEY)
Checks: $(grep '^PASS' <<<"$out" | cut -d' ' -f2 | paste -sd, | sed 's/,/, /g')" ||
  die "commit $sha is done, but the Jira comment failed: retry with comment-jira.sh only"
