# BugBusters workspace

Shared agent configuration lives at the repo root (`.agents/`, `.claude/`, `AGENTS.md`, `CLAUDE.md`, `.mcp.json`, `scripts/`, `tests/`), so the same setup works across multiple projects.

Each application lives in `projects/<name>/` with its own `package.json`, dependencies, and framework config:

- `projects/todo/` — Next.js 16 + Prisma ORM 8 todo app. See [projects/todo/README.md](projects/todo/README.md).

Run project commands from inside the project directory:

```bash
cd projects/todo
npm run dev
```

The root `package.json` only provides the shared agent CLI (`npm run ticket`, `npm run ticket-wf`, `npm run mcp`, `npm test`).
