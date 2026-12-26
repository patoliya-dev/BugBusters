# BugBusters workspace

One command, `/build-ticket <KEY>`, turns a Jira ticket into an approved spec, tested code and a pull request.

`/new-project [name]` starts a new app: a few questions, PRDs in `projects/<app>/prd/`, your approval, then the build, one milestone at a time.

- **Apps:** each one lives in `projects/<app>/` with its own README, start and test commands.
- **Specs:** OpenSpec runs per app, in `projects/<app>/openspec/`, so each app carries its own specs. Agents and skills stay shared at the repo root.
- **Agents:** `analyst`, `developer`, `tester` and `reviewer`, in `.claude/agents/`.
- **Skills:** in `.agents/skills/`, linked from `.claude/skills/`.

## Setup

1. Install Node.js 22.20+, the GitHub CLI (`gh`) and OpenSpec: `npm install -g @fission-ai/openspec@latest`.
2. Run `npm install` at the repo root.
3. Start Claude Code from the repo root and connect the `atlassian` server with `/mcp`.
4. Only if your login has several Jira sites, copy `.env.example` to `.env` and set `ATLASSIAN_SITE_URL`.
5. Check Jira access: `npm run ticket -- <KEY>`.

`npm test` at the root tests the shared Jira and MCP tools.
