# Features

F1 to F6 come from KAN-1. F7 to F9 are the web UI the user added. Anything KAN-1 does not say is marked `Assumption:`.

## Fields

| Todo field | Rule |
|---|---|
| id | unique, set by the app |
| title | required, 1 to 100 characters |
| description | optional text |
| status | `TODO`, `IN_PROGRESS` or `DONE`; default `TODO` |
| priority | `LOW`, `MEDIUM` or `HIGH`; default `MEDIUM` |
| dueDate | optional, `YYYY-MM-DD` |
| categoryId | optional, must be an existing category |
| subtasks | list of `{ id, title, done }`, empty by default |
| createdAt, updatedAt | UTC date and time, set by the app |

A category has an `id` (unique, set by the app) and a `name` (required, unique, not case-sensitive).

## F1 Categories API (must, AC1)
- `POST /categories` returns 201 and the category.
- `GET /categories` returns 200 and `{"data": [...]}`.
- `DELETE /categories/{id}` returns 204.
- A name that differs only in case from an existing one returns 409 `Category already exists`.
- `Assumption:` categories are listed in the order they were created.

## F2 Todos API (must, AC1 to AC3)
- `POST /todos` returns 201 and the todo, with defaults for fields not sent. `subtasks` in the body is ignored: a new todo always starts with an empty list.
- `GET /todos` returns 200 and `{"data": [...], "total": n, "page": n, "limit": n}`, where `total` counts the matching todos on all pages. Without parameters it returns the first 20 in the order they were created (KAN-2).
  - Filters, which must all match: `status` and `priority` (any letter case), `categoryId`, `search` (title or description, any letter case) and `overdue=true` (due before today in UTC and not `DONE`; `false` has no effect).
  - `sort` is `createdAt` (default), `dueDate` (no due date last) or `priority` (`LOW`, `MEDIUM`, `HIGH` in `asc`); `order` is `asc` (default) or `desc`. Ties stay in creation order.
  - `page` is from 1 (default 1, at most 9007199254740991) and `limit` from 1 to 100 (default 20), both digits only.
  - An invalid value returns 400, the first in this order: `Invalid status. Allowed values: TODO, IN_PROGRESS, DONE`, `Invalid priority. Allowed values: LOW, MEDIUM, HIGH`, `Invalid overdue. Allowed values: true, false`, `Invalid sort. Allowed values: createdAt, dueDate, priority`, `Invalid order. Allowed values: asc, desc`, `Invalid page. Use a number from 1`, `Invalid limit. Use a number from 1 to 100`.
  - `Assumption:` an empty `search`, or only spaces, does not filter; an empty or unknown `categoryId` gives an empty list; any other empty value is invalid.
  - `Assumption:` unknown parameters are ignored and the first value of a repeated one is used.
  - `Assumption:` `overdue`, `sort` and `order` must match exactly, including letter case.
  - `Assumption:` `search` text is trimmed and every character is matched literally.
- `GET /todos/{id}` returns 200 and the todo.
- `PATCH /todos/{id}` returns 200 and the todo. It changes only the fields sent and updates `updatedAt`. `null` clears `description`, `dueDate` or `categoryId`.
- `DELETE /todos/{id}` returns 204 and also deletes its subtasks.

## F3 Subtasks API (must, AC1)
- `POST /todos/{id}/subtasks` returns 201 and the todo.
- `PATCH /todos/{id}/subtasks/{subtaskId}` returns 200 and the todo. It changes `title` or `done`.
- `DELETE /todos/{id}/subtasks/{subtaskId}` returns 204.
- `Assumption:` a new subtask is always not done; `done` sent on create is ignored, as `subtasks` is on todo create.
- `Assumption:` subtask titles follow the todo title rules and use the same messages.
- `Assumption:` a subtask change also updates the todo's `updatedAt`.

## F4 Business rules (must, AC4)
- A todo cannot be set to `DONE` while any subtask is not done: 409 `Complete all subtasks first`.
- A `DONE` todo cannot get a new subtask or have a subtask reopened: 409 `Todo is already done`. It must be moved out of `DONE` first.
- A category used by any todo cannot be deleted: 409 `Category is in use`.
- `Assumption:` renaming or deleting a subtask of a `DONE` todo is allowed, because KAN-1 forbids only adding and reopening.

## F5 Errors (must, AC5)
Every error is `{"error": "<message>"}`.

| Status | Message |
|---|---|
| 400 | Title is required |
| 400 | Title must be 100 characters or less |
| 400 | Invalid status. Allowed values: TODO, IN_PROGRESS, DONE |
| 400 | Invalid priority. Allowed values: LOW, MEDIUM, HIGH |
| 400 | Invalid due date. Use YYYY-MM-DD |
| 400 | Category does not exist |
| 400 | Category name is required |
| 400 | Invalid request body |
| 404 | Todo not found |
| 404 | Subtask not found |
| 404 | Category not found |
| 409 | Category already exists |
| 409 | Category is in use |
| 409 | Complete all subtasks first |
| 409 | Todo is already done |

- Titles and names made only of spaces count as empty.
- `Assumption:` when several apply, the order is 404, then 400 (in the order title, description, status, priority, dueDate, categoryId), then 409.
- `Assumption:` an impossible date such as `2026-02-30` is an invalid due date.
- `Assumption:` a JSON body that is not an object, a non-text `description` or a non-boolean `done` returns 400 `Invalid request body`.
- `Assumption:` an unexpected failure returns 500 `{"error": "Internal server error"}` with no internal details.

## F6 Storage, commands and tests (must, AC6 to AC8)
- Data is still there after the app restarts.
- From a fresh clone, one command installs and starts the app on port 8080 and one command runs the tests. Both are in the README.
- Automated tests cover AC1 to AC5 and all pass.

## F7 Todo screen (must, user request)
- `/` lists every todo in creation order with title, status, priority, due date, category and subtask progress.
- The user can add a todo with only a title, open it, edit every editable field, clear optional ones, and delete it after confirming.
- An error from the API appears next to the action that caused it, with the API's message, and typed text is kept.
- Empty, loading and failed-to-load states each say what to do next.

## F8 Subtasks and categories on screen (must, user request)
- The user can add, rename, tick, untick and delete subtasks.
- While any subtask is open, the UI shows how many remain and does not offer `DONE`.
- On a `DONE` todo, adding or reopening a subtask is unavailable and the UI says to move the todo out of done first.
- The user can add categories and delete unused ones. Deleting one in use shows `Category is in use`.

## F9 Accessible and responsive UI (must)
- Every action works by keyboard with visible focus, and every control has a label.
- Text contrast is at least 4.5:1 in light and dark.
- There is no horizontal scroll at 375px wide.
