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

## API

| Endpoint | Does |
|---|---|
| `GET /categories` | List categories |
| `POST /categories` | Create a category |
| `DELETE /categories/{id}` | Delete an unused category |
| `GET /todos` | List todos |
| `POST /todos` | Create a todo |
| `GET /todos/{id}` | Read a todo |
| `PATCH /todos/{id}` | Change a todo |
| `DELETE /todos/{id}` | Delete a todo |
