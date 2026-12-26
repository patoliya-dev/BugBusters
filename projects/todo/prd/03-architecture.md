# Architecture

## Stack
| Part | Choice |
|---|---|
| App | Next.js 16 (App Router), React 19, strict TypeScript: one app for API and UI |
| Storage | SQLite through `better-sqlite3`, one local file (`Assumption:` library choice) |
| UI | shadcn/ui, Tailwind CSS |
| Tests | Vitest for API, rules and components; Playwright for a few browser checks (`Assumption:`) |
| Tooling | Bun for installs and scripts; the server runs on Node.js 22 or later |

shadcn/ui: preset `nova`, base `base`, template `next`. No preset code; colours, font and radius come from `07-design.md`.

## Layout
```
projects/todo/
  app/
    page.tsx                 UI at /
    categories/…/route.ts    API handlers: parse input, format responses
    todos/…/route.ts
  components/                UI
  lib/                       validation, business rules, storage, errors
  tests/
  data/                      SQLite file, gitignored
```
The API uses the exact paths in KAN-1, with no `/api` prefix. The only page is `/`, so pages and endpoints do not clash.

## Behaviour
- Rules live in `lib/`, and the UI calls the same HTTP endpoints as any other client.
- A change that checks a rule and then writes runs in one transaction.
- Queries are parameterised.
- The database file and tables are created on first start.
- Tests use a temporary database, never the real file.

## Auth
None. Login is out of scope.

## Environment variables
| Name | Purpose | Default |
|---|---|---|
| `DATABASE_PATH` | SQLite file location | `./data/todo.db` |
| `PORT` | HTTP port | `8080` |

## Commands (from `projects/todo`)
- Install and start: `bun run up` (installs, builds, then serves on port 8080)
- Install and test: `bun install && bun run test`
- Also: `dev`, `typecheck`, `lint`, `build`, `start`, `test:smoke`
