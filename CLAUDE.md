@AGENTS.md

# Project rules (low token)

- Testing: load `verify-app` (lean ladder: typecheck/lint → build → `npm run test:smoke` → browser). Browser tools: `playwright` MCP (`.mcp.json`), `webapp-testing`, or `playwright-cli`.
- Token budget: load `token-frugal` for any multi-step or test-heavy task. Default: narrow reads (`rg -n`, `sed -n`), capped command output, no screenshots unless asked, 1–3 line final answers.
- MCP servers: `shadcn` (registry) and `playwright` (headless, compact text snapshots). Enable extra Playwright `--caps` only when needed.

# `/build-ticket` scripts

Use these instead of sequential Jira MCP calls or full-file reads. Config: `JIRA_*` env vars or `.env` (see `.env.example`); never hardcode or print them. The app is the one folder in `projects/` (override with `APP_DIR`), or the repo root if there is none.

1. **Analyst**: `scripts/fetch-jira.sh <KEY>` once for summary, description, acceptance criteria, comments and attachment list. If attachments exist, `scripts/fetch-jira-attachments.sh <KEY>` saves them to `/tmp/jira-<KEY>/` and prints previews; read further only with `rg -n` / `sed -n`. If unclear, ask with `scripts/comment-jira.sh <KEY> "<QUESTIONS>"` and stop. Name the OpenSpec change `<key-in-lowercase>-<slug>`.
2. **Developer**: only after an engineer approves the spec, `scripts/start-ticket.sh <KEY>` creates or resumes the ticket branch.
3. **Tester**: `scripts/test.sh` runs every app check while iterating. Finish with `scripts/verify-ready.sh <KEY>` (branch, tests, OpenSpec, staged files) and report its output.
4. **Reviewer**: review `git diff --cached`, not full files.
5. **After review passes**: `scripts/commit-ticket.sh <KEY> "<SUMMARY>"` re-runs the gate, commits as `<KEY>: <SUMMARY>` and comments the commit ID on Jira. Don't commit or comment separately.

Other: `scripts/start.sh` installs, builds and starts the app on port 8080. `scripts/doctor.sh` checks tools, Jira login and required workspace files.
