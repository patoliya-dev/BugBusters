#!/usr/bin/env bash
. "$(dirname "$0")/_lib.sh"
need_key "$@"

body=$(jira "/rest/api/3/issue/$KEY?fields=*all&expand=names") || die "fetch $KEY failed: ${body:0:300}"

jq -c '
def trim: gsub("^\\s+|\\s+$"; "");
def adf:
  if type == "string" then .
  elif type == "array" then map(adf) | join("")
  elif type != "object" then ""
  elif .type == "text" then
    .text as $t | ([.marks[]? | select(.type == "link") | .attrs.href][0]) as $h
    | if $h and $h != $t then "\($t) (\($h))" else $t end
  elif .type == "hardBreak" then "\n"
  elif .type == "date" then .attrs.timestamp | tonumber / 1000 | floor | todate | .[:10]
  elif .type == "listItem" or .type == "taskItem" then "- " + (.content | adf | trim) + "\n"
  elif .type == "tableCell" or .type == "tableHeader" then (.content | adf | trim) + " | "
  elif .type == "paragraph" or .type == "heading" or .type == "codeBlock" or .type == "tableRow" then (.content | adf) + "\n"
  elif .content then .content | adf
  else .attrs.text // .attrs.shortName // .attrs.url // "" end;
([.names // {} | to_entries[] | select(.value | test("acceptance criteria"; "i")) | .key]) as $ac
| {
  key,
  summary: .fields.summary,
  description: (.fields.description | adf | trim),
  acceptanceCriteria: ([.fields[$ac[]] | adf | trim | select(. != "")] | join("\n")),
  comments: [.fields.comment.comments[]? | {author: .author.displayName, text: (.body | adf | trim)}],
  attachments: [.fields.attachment[]? | {id, filename, mimeType, size, content}]
} | if .acceptanceCriteria == "" then del(.acceptanceCriteria) else . end' <<<"$body"

jq -r '.fields.comment | select((.total // 0) > (.comments | length)) | "WARN: \(.comments | length) of \(.total) comments returned"' <<<"$body" >&2
