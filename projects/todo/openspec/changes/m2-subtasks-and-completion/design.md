# Design

## Context
M1 left `lib/todos.ts` returning an empty `subtasks` list. Tables are created with `CREATE TABLE IF NOT EXISTS` when the database is first opened.

## Goals / Non-Goals

**Goals:**
- Every rule that reads and then writes stays correct when two requests arrive together.

**Non-Goals:**
- Ordering subtasks by hand, or a migration framework.

## Decisions

**New `subtasks` table**: `id` (AUTOINCREMENT), `todo_id` (references `todos`, `ON DELETE CASCADE`), `title`, `done` (0 or 1), with an index on `todo_id`. A new table needs no migration, so M1 databases keep working.

**`lib/subtasks.ts` holds the subtask rules**, next to `lib/todos.ts`. Routes: `app/todos/[id]/subtasks/route.ts` and `app/todos/[id]/subtasks/[subtaskId]/route.ts`.

**Listing uses one query for all subtasks**, grouped in memory, instead of one query per todo.

**Each change runs in one immediate transaction** that also moves the todo's `updatedAt` forward, with the same rule as M1 (at least one millisecond later). Share that code instead of copying it.

**The 404s are checked before the body is parsed, and again inside the transaction**, as M1 does for todos.

**Title checks are shared with todos**, so the messages cannot drift apart.

## Risks / Trade-offs
- [A `DONE` todo could hold an open subtask if a rule were bypassed] → the only writes that could cause it (status to `DONE`, add, reopen) are checked in the same transaction as the write.
