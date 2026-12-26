set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

die() { echo "ERROR: $*" >&2; exit 1; }
command -v jq >/dev/null || die "jq is required"

need_key() {
  KEY=${1:-}
  [[ $KEY =~ ^[A-Z][A-Z0-9_]*-[0-9]+$ ]] || die "usage: $(basename "$0") <TICKET_KEY>"
}

app_dir() {
  if [[ -n ${APP_DIR:-} ]]; then echo "$APP_DIR"; return; fi
  shopt -s nullglob
  local apps=(projects/*/package.json)
  ((${#apps[@]} < 2)) || die "several apps in projects/, set APP_DIR"
  if ((${#apps[@]})); then dirname "${apps[0]}"; else echo .; fi
}

install_deps() {
  [[ node_modules/.package-lock.json -nt package-lock.json ]] && return
  if [[ -f package-lock.json ]]; then npm ci --no-audit --no-fund; else npm install --no-audit --no-fund; fi
}

has_script() { jq -e --arg s "$1" '.scripts[$s]' package.json >/dev/null; }

jira() {
  local path=$1; shift
  if [[ -z ${JIRA_API_TOKEN:-} && -f .env ]]; then set -a; . ./.env; set +a; fi
  : "${JIRA_BASE_URL:?not set}" "${JIRA_EMAIL:?not set}" "${JIRA_API_TOKEN:?not set}"
  # -K keeps the token out of the process list
  curl -sS --fail-with-body --max-time 60 \
    -K <(printf 'user = "%s:%s"\n' "$JIRA_EMAIL" "$JIRA_API_TOKEN") \
    "$@" "${JIRA_BASE_URL%/}$path"
}
