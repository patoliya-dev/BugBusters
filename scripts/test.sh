#!/usr/bin/env bash
. "$(dirname "$0")/_lib.sh"

dir=$(app_dir)
cd "$dir"
log=$(mktemp)
trap 'rm -f "$log"' EXIT
run() {
  local name=$1; shift
  if CI=1 "$@" >"$log" 2>&1; then echo "PASS $name"; else echo "FAIL $name"; tail -n 15 "$log" | cut -c1-300; exit 1; fi
}

run install install_deps
ran=0
for s in typecheck lint test build test:smoke; do
  has_script "$s" || continue
  run "$s" npm run -s "$s"
  ran=1
done
((ran)) || die "no test scripts in $dir/package.json"
