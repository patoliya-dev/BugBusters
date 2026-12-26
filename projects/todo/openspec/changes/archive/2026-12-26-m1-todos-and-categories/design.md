# Design

## Context
Next.js 16 scaffold with one page at `/`. Tests build the app once and call it over HTTP through `scripts/server.mjs`, with a temporary `DATABASE_PATH` per test file. The PRD fixes the stack and the paths.

## Goals / Non-Goals

**Goals:**
- Handlers that only parse input and format responses, with rules and storage in `lib/`.
- Modules M2 can extend with subtasks without rework.

**Non-Goals:**
- A general repository layer, an ORM or a migration framework.
- Subtask storage; M2 adds its table.

## Decisions

**Modules**
- `lib/errors.ts`: an `ApiError` with a status and message.
- `lib/http.ts`: reads a JSON object body, and wraps handlers so `ApiError` becomes `{"error"}` and anything else is logged on the server and becomes the 500.
- `lib/db.ts`: opens the database and creates the tables.
- `lib/validation.ts`: pure field checks.
- `lib/categories.ts`, `lib/todos.ts`: rules and queries.
- Routes: `app/categories/route.ts`, `app/categories/[id]/route.ts`, `app/todos/route.ts`, `app/todos/[id]/route.ts`.

**Open the database on first use, not on import.** `next build` imports route modules, and a build must not create a data file. The connection is kept on `globalThis` so development reloads reuse it. The parent folder is created first, and foreign keys are switched on.

**Ids are `INTEGER PRIMARY KEY AUTOINCREMENT`, returned as text.** AUTOINCREMENT keeps deleted ids from being reused, and ordering by id gives creation order. An id from a request matches only its exact text form, so `01`, `1.0` and `1abc` are unknown. A `categoryId` sent as a number is unknown too.

**Category names keep a `name_key`**, the trimmed name in lower case computed in JavaScript, with a UNIQUE constraint. SQLite's NOCASE only covers ASCII letters.

**`better-sqlite3` is synchronous**, and each change that checks and then writes runs in one transaction, so nothing can slip in between.

**`updatedAt` always moves forward.** When the clock gives the same millisecond as the stored value, use one millisecond later.

**Title length counts characters, not UTF-16 units**, so an emoji is not counted twice.

**Real dates only.** The due date must match `YYYY-MM-DD` and survive a round trip through a UTC date.

**A 404 is checked before the body is parsed**, as the error order requires.

## Risks / Trade-offs
- [Two app processes on one file] → supported by SQLite locking; set a busy timeout.
- [Next.js answers unsupported methods and unknown paths itself] → outside KAN-1's list of errors, so left as they are.
