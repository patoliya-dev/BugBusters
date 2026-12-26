# BugBusters workspace

One command, `/build-ticket <KEY>`, turns a Jira ticket into an approved spec, tested code and a pull request.

`/new-project [name]` starts a new app: a few questions, PRDs in `projects/<app>/prd/`, your approval, then the build, one milestone at a time. For a UI, you can design the theme on [shadcn/create](https://ui.shadcn.com/create) and paste the preset code.

Each project gets its own command: `/todo PROJ-123` delivers a ticket in `projects/todo/`, `/todo <request>` handles anything else, and `/todo` alone shows what is next.

`/code-review <github-url>` reviews a pull request, commit, compare, branch or whole repository, and posts findings on the PR only if you agree. Without a URL it reviews your local changes. It replaces the `/code-review` built into Claude Code while you work in this repo.

- **Apps:** each one lives in `projects/<app>/` with its own README, start and test commands.
- **Specs:** OpenSpec runs per app, in `projects/<app>/openspec/`, so each app carries its own specs. Agents and skills stay shared at the repo root.
- **Catalogs:** `projects/<app>/CATALOG.md` lists files and exports, so agents don't rescan the app. Refresh with `bun run project catalog <app>`; the Notes section is yours.
- **Code memory:** `codebase-memory-mcp` indexes each app. `bun run project find <app> <words>` and `callers <app> <function>` re-index first, so results are current. `.cbmignore` keeps `.env` files out.
- **Agents:** `analyst`, `developer`, `tester` and `reviewer`, in `.claude/agents/`.
- **Skills:** in `.agents/skills/`, linked from `.claude/skills/`. Every UI project uses `frontend-design`, `emil-design-eng`, `web-design-guidelines` and `shadcn`.

## Setup

1. Install [Bun](https://bun.sh), Node.js 22.20+ (the shared scripts run on it), the GitHub CLI (`gh`) and OpenSpec: `bun add -g @fission-ai/openspec@latest`.
2. Run `bun install` at the repo root. Optional: put [codebase-memory-mcp](https://github.com/DeusData/codebase-memory-mcp) on your `PATH` for code memory and run `codebase-memory-mcp config set auto_index true`; without it, everything else still works.
3. Start Claude Code from the repo root and connect the `atlassian` server with `/mcp`.
4. Only if your login has several Jira sites, copy `.env.example` to `.env` and set `ATLASSIAN_SITE_URL`.
5. Check Jira access: `bun run ticket <KEY>`.

`bun run test` at the root tests the shared command-line tools.
