# BugBusters workspace

Shared agent configuration lives at the repo root (`.agents/`, `.claude/`, `AGENTS.md`, `CLAUDE.md`, `.mcp.json`, `scripts/`, `tests/`), so the same setup works across multiple projects.

Each application lives in `project/<name>/` with its own `package.json`, dependencies, and framework config:

- `project/todo/` — Next.js 16 + Prisma ORM 8 todo app. See [project/todo/README.md](project/todo/README.md).

Run project commands from inside the project directory:

```bash
cd project/todo
npm run dev
```

The root `package.json` only provides the shared agent CLI (`npm run ticket`, `npm run ticket-wf`, `npm run mcp`, `npm test`).

## Setup

Needs Node.js 22.20+, `jq`, `curl` and OpenSpec (`npm install -g @fission-ai/openspec@latest`).

```sh
cp .env.example .env   # fill in the Jira settings
scripts/doctor.sh      # check tools, Jira login and workspace files
```

## Commands

```sh
scripts/start.sh   # install, build and start the app on port 8080
scripts/test.sh    # install and run all checks
```
