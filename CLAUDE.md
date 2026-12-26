# Workspace

- **Repo root is shared by all projects:** agents in `.claude/agents/`, skills in `.agents/skills/` (linked from `.claude/skills/`), MCP servers in `.mcp.json`, Jira/MCP command-line tools in `scripts/`, and their tests in `tests/`. The root `package.json` serves only those tools.
- **Each app lives in `projects/<app>/`** with its own `package.json`, tests and `openspec/` (`specs/` = current behaviour, `changes/` = one folder per ticket). Run app and `openspec` commands from that folder. Never create `openspec/` at the repo root.

# Rules

- **Tickets:** deliver them only through `/build-ticket <KEY>`. No branch and no app code until an engineer approves the spec.
- **Human approval, every time:** never commit, push or post to Jira until a human has approved that exact action.
- **Secrets:** never read, print, load or commit any `.env` file, token or credential. `.env.example` is safe to read.

# Which skill to load

- `build-ticket`: deliver a Jira ticket.
- `new-project`: start a new app in `projects/` (questions, PRDs, approval, then build by milestone).
- `coding-standards`: before writing or reviewing app code.
- `vitest-testing`: writing or fixing tests. `verify-app`: checking that an app works.
- `mcp-shortcuts`: Jira, Confluence or MCP work outside `/build-ticket`.

# Token budget

- Read narrowly: `rg -n` to locate, `sed -n 'A,Bp'` to read. Never open lockfiles, `.next/`, `node_modules/` (except docs you need) or generated files in full.
- Cap output (`| tail -n 40`, `git diff --stat` before `git diff`) and batch independent commands.
- Load only the skills the task needs. Outside `/build-ticket` and `/new-project`, don't use subagents for small tasks.
- Stop when checks pass. Reply in 1–3 lines, unless a skill or agent defines its own output.
