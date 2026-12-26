# Tasks

## 1. Foundations

- [x] 1.1 Add `lib/errors.ts` and `lib/http.ts`; verify `bun run typecheck` passes
- [x] 1.2 Add `lib/db.ts` with the `categories` and `todos` tables, opened on first use; verify `bun run build` creates no data file
- [x] 1.3 Add `lib/validation.ts` for the todo and category fields; verify `bun run typecheck` passes

## 2. Endpoints

- [x] 2.1 Add `lib/categories.ts` and the `/categories` routes; verify create, list and delete with curl
- [x] 2.2 Add `lib/todos.ts` and the `/todos` routes; verify create, list, get, change and delete with curl
- [x] 2.3 List the endpoints in `README.md`; verify the start and test commands there still work
- [x] 2.4 Run `bun run typecheck`, `lint`, `build` and `test:smoke`; verify all pass

## 3. Tests

- [x] 3.1 Cover every scenario in `specs/categories/spec.md` over HTTP; verify they pass
- [x] 3.2 Cover every scenario in `specs/todos/spec.md` over HTTP; verify they pass
- [x] 3.3 Cover restart and first start from `specs/app-operation/spec.md`; verify they pass
- [x] 3.4 Run `bun run test`; verify the whole suite passes
