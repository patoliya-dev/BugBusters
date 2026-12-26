#!/usr/bin/env bash
. "$(dirname "$0")/_lib.sh"

dir=$(app_dir)
cd "$dir"
install_deps
if has_script build; then npm run build; fi
PORT=${PORT:-8080} exec npm start
