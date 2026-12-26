# Design

## Context

`listTodos()` in `lib/todos.ts` reads all todos and all subtasks in one transaction; only `app/todos/route.ts` calls it. `validateChoice` in `lib/validation.ts` already builds the "Invalid X. Allowed values: ..." messages. Todo ids only grow, so id order is creation order.

## Goals / Non-Goals

**Goals:** filter, sort, count and page in SQLite, in one transaction, so `data` and `total` agree.

**Non-Goals:** saved filters, several values per filter, new indexes, UI changes.

## Decisions

- **Validation**: add `validateListQuery(params: URLSearchParams)` to `lib/validation.ts`, reusing `validateChoice`. Upper-case `status` and `priority` first. Leave the body rules alone: they stay case-sensitive. `params.get` gives the first of repeated values.
- **SQL safety**: build `WHERE` from fixed fragments with bound values, and pick `ORDER BY` from a fixed map. Never put request text in the SQL.
- **Search**: register a deterministic SQLite function that lower-cases with JavaScript and passes `null` through, and match with `instr`. `LIKE` was rejected: it ignores case for A to Z only and needs wildcards escaped.
- **Category**: bind `toRowId(categoryId)`. An unknown id becomes `null` or matches no row, so the list is empty without a lookup.
- **Overdue**: `due_date < today AND status <> 'DONE'`, with today from `new Date().toISOString().slice(0, 10)`.
- **Order**: `createdAt` sorts by `todos.id` in the chosen direction. `priority` sorts by a `CASE` rank, then `todos.id` ascending. `dueDate` sorts by `due_date IS NULL`, then `due_date`, then `todos.id` ascending.
- **Subtasks**: load only those of the todos on the page.

## Risks / Trade-offs

- [Clients see only 20 todos by default] → stated as breaking in the proposal and README; `todo-web-ui` must read all pages or offer paging.
- [Search reads every todo] → fine for a small single-user database.
- [A todo added or deleted between two requests can shift pages] → normal for numbered pages, and the ticket asks for them.
