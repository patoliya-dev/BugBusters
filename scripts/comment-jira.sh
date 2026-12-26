#!/usr/bin/env bash
. "$(dirname "$0")/_lib.sh"
need_key "$@"

[[ ${2:-} =~ [^[:space:]] ]] || die "usage: comment-jira.sh <TICKET_KEY> \"<MESSAGE>\""

payload=$(jq -nc --arg m "$2" '{body: {type: "doc", version: 1, content: [
  $m | gsub("\r"; "") | split("\n")[] | select(test("\\S"))
  | {type: "paragraph", content: [{type: "text", text: .}]}
]}}')

body=$(jira "/rest/api/3/issue/$KEY/comment" -H 'Content-Type: application/json' --data-binary @- <<<"$payload") ||
  die "comment on $KEY failed: ${body:0:300}"
jq -c --arg key "$KEY" '{key: $key, commentId: .id}' <<<"$body"
