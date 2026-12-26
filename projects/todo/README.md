# Todo

A todo app with a REST API and a web UI: categories, priorities, due dates and subtasks. The product spec is in `prd/`.

Needs [Bun](https://bun.sh) and Node.js 22 or later. Run everything from `projects/todo`.

| Task | Command |
|---|---|
| Install and start on http://localhost:8080 | `bun run up` |
| Install and run the tests | `bun install && bun run test` |

Use `bun run test`, not `bun test`, which starts a different test runner.

Data is stored in `data/todo.db`. Set `DATABASE_PATH` or `PORT` to change the file or the port; see `.env.example`.

Other scripts: `dev`, `build`, `start`, `typecheck`, `lint`, `format`, and `test:smoke` (after a build).

## Web UI

Open http://localhost:8080. Add, search, filter, sort and edit todos, tick off their subtasks and manage categories. A todo's ring fills as its subtasks are done; when none are left open, press it to mark the todo done. The theme follows the system setting.

## API

| Endpoint | Does |
|---|---|
| `GET /categories` | List categories |
| `POST /categories` | Create a category |
| `DELETE /categories/{id}` | Delete an unused category |
| `GET /todos` | List, filter, search, sort and page todos |
| `POST /todos` | Create a todo |
| `GET /todos/{id}` | Read a todo |
| `PATCH /todos/{id}` | Change a todo |
| `DELETE /todos/{id}` | Delete a todo and its subtasks |
| `POST /todos/{id}/subtasks` | Add a subtask |
| `PATCH /todos/{id}/subtasks/{subtaskId}` | Change a subtask's `title` or `done` |
| `DELETE /todos/{id}/subtasks/{subtaskId}` | Delete a subtask |

`GET /todos` returns `{"data": [...], "total": n, "page": n, "limit": n}`, where `total` counts the matching todos on all pages. **Without `limit` it returns at most 20 todos**, so read the other pages to get them all.

| Parameter | Values |
|---|---|
| `status` | `TODO`, `IN_PROGRESS`, `DONE` (any letter case) |
| `priority` | `LOW`, `MEDIUM`, `HIGH` (any letter case) |
| `categoryId` | a category id; an unknown or empty one matches nothing |
| `search` | text in the title or description, any letter case; surrounding spaces are removed and empty text does not filter |
| `overdue` | `true` (due before today in UTC and not `DONE`) or `false` (no effect) |
| `sort` | `createdAt` (default), `dueDate` (todos without one come last), `priority` (`LOW` first in `asc`) |
| `order` | `asc` (default) or `desc`; ties stay in creation order |
| `page` | from 1 (default) to 9007199254740991 |
| `limit` | 1 to 100, default 20 |

All filters sent must match. An invalid value returns 400 `{"error": "..."}`; unknown parameters are ignored and only the first of a repeated one is used.

Completion rules, both answered with 409:

- A todo cannot be set to `DONE` while a subtask is not done: `Complete all subtasks first`.
- A `DONE` todo cannot get a new subtask or have one reopened: `Todo is already done`. Renaming and deleting its subtasks is allowed.
