#!/usr/bin/env bash
. "$(dirname "$0")/_lib.sh"
need_key "$@"

base=${BASE_BRANCH:-main}
if git show-ref -q --verify "refs/heads/$KEY"; then
  git switch -q "$KEY"; echo "resumed $KEY"
else
  git switch -q --no-track -c "$KEY" "$base"; echo "created $KEY from $base"
fi
