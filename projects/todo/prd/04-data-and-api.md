# Data and API

## Entities
| Table | Columns |
|---|---|
| categories | id, name, name_key (lowercased, unique) |
| todos | id, title, description, status, priority, due_date, category_id (to categories), created_at, updated_at |
| subtasks | id, todo_id (to todos, deleted with it), title, done |

A category has many todos; a todo has at most one category and many subtasks.

## Representation
- `Assumption:` ids are text in JSON, as in the KAN-1 example (`"id": "1"`), and are never reused.
- `Assumption:` titles and names are trimmed before they are checked and saved.
- `Assumption:` times are ISO 8601 UTC with milliseconds (`2026-12-26T05:00:00.000Z`), so two quick edits get different `updatedAt` values. The KAN-1 example shows whole seconds.
- `Assumption:` fields the app sets, and unknown fields, are ignored when sent.
- `Assumption:` `PATCH` with `{}` succeeds and updates `updatedAt`.

## Endpoints
| Method and path | Success | Possible errors |
|---|---|---|
| `POST /categories` | 201 category | 400, 409 |
| `GET /categories` | 200 `{"data": [...]}` | |
| `DELETE /categories/{id}` | 204 | 404, 409 |
| `POST /todos` | 201 todo | 400 |
| `GET /todos` | 200 `{"data": [...], "total": n, "page": n, "limit": n}` | 400 |
| `GET /todos/{id}` | 200 todo | 404 |
| `PATCH /todos/{id}` | 200 todo | 400, 404, 409 |
| `DELETE /todos/{id}` | 204 | 404 |
| `POST /todos/{id}/subtasks` | 201 todo | 400, 404, 409 |
| `PATCH /todos/{id}/subtasks/{subtaskId}` | 200 todo | 400, 404, 409 |
| `DELETE /todos/{id}/subtasks/{subtaskId}` | 204 | 404 |

`GET /todos` takes the optional query parameters `status`, `priority`, `categoryId`, `search`, `overdue`, `sort`, `order`, `page` and `limit` (rules in F2 of `02-features.md`). It returns at most 20 todos unless `limit` says otherwise.

## Example
`POST /todos` with `{"title": "Prepare demo", "priority": "HIGH", "dueDate": "2026-12-31"}` returns 201:
```json
{
  "id": "1",
  "title": "Prepare demo",
  "description": null,
  "status": "TODO",
  "priority": "HIGH",
  "dueDate": "2026-12-31",
  "categoryId": null,
  "subtasks": [],
  "createdAt": "2026-12-26T05:00:00.000Z",
  "updatedAt": "2026-12-26T05:00:00.000Z"
}
```
