# Tasks

## 1. Subtasks

- [x] 1.1 Add the `subtasks` table to `lib/db.ts` and return real subtasks from `lib/todos.ts`; verify the existing tests pass
- [x] 1.2 Add subtask validation, `lib/subtasks.ts` and the two subtask routes; verify add, change and delete with curl
- [x] 1.3 Block `DONE` while a subtask is open; verify the 409 and its message with curl
- [x] 1.4 Add the subtask endpoints and the completion rules to `README.md`; verify they match the spec
- [x] 1.5 Run `bun run typecheck`, `lint`, `build` and `test:smoke`; verify all pass

## 2. Tests

- [x] 2.1 Cover every scenario in `specs/subtasks/spec.md` over HTTP; verify they pass
- [x] 2.2 Cover the new scenarios in `specs/todos/spec.md` over HTTP; verify they pass
- [x] 2.3 Extend the restart test with subtasks, and check that a database made by M1 still works; verify they pass
- [x] 2.4 Run `bun run test`; verify the whole suite passes
