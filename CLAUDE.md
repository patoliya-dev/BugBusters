@AGENTS.md

# Workspace layout

- **Common agent config at repo root:** `.agents/`, `.claude/`, `.mcp.json`, `AGENTS.md`, `CLAUDE.md`, `skills-lock.json`, `scripts/ticket*.mjs`, `scripts/mcp*.mjs`, `tests/`, `vitest.config.ts`. Shared across all projects — keep agent config out of `project/*/`.
- **Projects under `project/<name>/`:** current app is `project/todo/`. Each project has its own `package.json`, `node_modules`, and framework config. Run project commands from inside that directory (`cd project/todo && npm run ...`), e.g. `npm run dev`, `npm run test:smoke`, `npm run db:*`.
- **Root `package.json`** only exposes shared agent CLI commands (`npm run ticket`, `npm run ticket-wf`, `npm run mcp`, `npm test` for agent CLI tests).

# Project rules (low token)

- **Skills:** `/build-ticket <KEY|URL>` (gated end-to-end delivery: plan approval → code → Vitest tests + verify → human review → branch/commit/push/PR → Jira status + PR comment); load `vitest-testing` when writing/fixing tests; `mcp-shortcuts` for any MCP / Jira / Confluence work; `verify-app` for testing (inside the project dir; lean ladder: typecheck/lint/`npm test` → build → `npm run test:smoke` → browser); `token-frugal` for multi-step or test-heavy tasks. One skill at a time.
- **Ticket workflow CLI:** `npm run ticket-wf -- branch <KEY> [--dry]`, `status <KEY> "In Progress"`, `pr <KEY> <PR_URL> [--notes "..."]`, `comment <KEY> --body "..."`. Branch is `BUG/<KEY>` for Bug issues, `feat/<KEY>` otherwise; Jira statuses are `To Do`, `In Progress`, `In Review`, `Done`.
- **Jira tickets (never browse/discover in chat):** `npm run ticket -- KAN-2` (key, URL, or bare number `2`). Prints summary, status, type, priority, assignee, reporter, labels, URL, trimmed description, and recent comments in one shot. Flags: `--full`, `--comments N`, `--max-desc N`, `--json`. Search: `npm run ticket -- --search "pagination"` or `--jql "project = KAN AND status = 'To Do'"`. Auth/cloudId are handled by `scripts/mcp-client.mjs` via Claude Code's cached Atlassian OAuth token (never read/print the token; reconnect via `/mcp` if expired).
- **Other Atlassian calls:** `npm run mcp -- --list`, `npm run mcp -- --schema <tool>`, `npm run mcp -- <tool> '{"json":true}'` (auto-injects `cloudId`, `--full` for uncapped output). Prefer JQL/CQL and `view: "compact"`; avoid `search` (Rovo credits).
- **MCP servers (`.mcp.json`):** `atlassian` (Jira/JSM/Confluence, OAuth), `playwright` (headless, `browser_find` / scoped `browser_snapshot`, no screenshots unless asked), `shadcn` (registry), `next-devtools` (running `npm run dev` errors/routes), `context7` (docs for non-Next.js libs; Next.js 16 docs live in `node_modules/next/dist/docs/`). `github` is **not** configured in `.mcp.json` despite being listed in `.claude/settings.local.json` — use `gh` CLI or re-add with `GITHUB_PAT`.
- **Token budget:** narrow reads (`rg -n`, `sed -n`), capped command output (`| tail -n 40`), no subagents for small tasks, 1–3 line final answers.

# `/build-ticket` scripts

Use these instead of sequential Jira MCP calls or full-file reads. Config: `JIRA_*` env vars or `.env` (see `.env.example`); never hardcode or print them. The app is the one folder in `projects/` (override with `APP_DIR`), or the repo root if there is none.

1. **Analyst**: `scripts/fetch-jira.sh <KEY>` once for summary, description, acceptance criteria, comments and attachment list. If attachments exist, `scripts/fetch-jira-attachments.sh <KEY>` saves them to `/tmp/jira-<KEY>/` and prints previews; read further only with `rg -n` / `sed -n`. If unclear, ask with `scripts/comment-jira.sh <KEY> "<QUESTIONS>"` and stop. Name the OpenSpec change `<key-in-lowercase>-<slug>`.
2. **Developer**: only after an engineer approves the spec, `scripts/start-ticket.sh <KEY>` creates or resumes the ticket branch.
3. **Tester**: `scripts/test.sh` runs every app check while iterating. Finish with `scripts/verify-ready.sh <KEY>` (branch, tests, OpenSpec, staged files) and report its output.
4. **Reviewer**: review `git diff --cached`, not full files.
5. **After review passes**: `scripts/commit-ticket.sh <KEY> "<SUMMARY>"` re-runs the gate, commits as `<KEY>: <SUMMARY>` and comments the commit ID on Jira. Don't commit or comment separately.

Other: `scripts/start.sh` installs, builds and starts the app on port 8080. `scripts/doctor.sh` checks tools, Jira login and required workspace files.
