#!/usr/bin/env bash
. "$(dirname "$0")/_lib.sh"
need_key "$@"

body=$(jira "/rest/api/3/issue/$KEY?fields=attachment") || die "fetch $KEY failed: ${body:0:300}"
list=$(jq -r '.fields.attachment[]? | "\(.id) \(.filename | gsub("[^A-Za-z0-9._-]"; "_"))"' <<<"$body")
[[ -n $list ]] || { echo "no attachments"; exit 0; }

dir=/tmp/jira-$KEY
mkdir -p "$dir"
rc=0
while read -r id name; do
  f=$dir/$id-$name
  if ! jira "/rest/api/3/attachment/content/$id" -L -o "$f"; then
    rm -f "$f"; echo "FAIL $name"; rc=1; continue
  fi
  echo "== $f ($(wc -l <"$f") lines)"
  if grep -Iq . "$f"; then head -n 30 "$f" | cut -c1-300; else echo "(binary or empty)"; fi
done <<<"$list"
exit $rc
