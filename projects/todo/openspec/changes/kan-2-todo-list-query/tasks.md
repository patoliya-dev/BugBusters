# Tasks

## 1. List query

- [x] 1.1 Add `validateListQuery` to `lib/validation.ts` with the defaults, messages and error order in the spec; verify each message with curl (AC2, AC6)
- [x] 1.2 Add the filters and the matching `total` to `listTodos`; verify each filter, several together and an unknown category with curl (AC1, AC2, AC7)
- [x] 1.3 Add sorting with creation-order ties and missing due dates last; verify each sort in both orders with curl (AC3, AC4)
- [x] 1.4 Add paging, load only the page's subtasks, and return `page` and `limit` from `app/todos/route.ts`; verify a middle page, the last page and one past the end with curl (AC5)
- [x] 1.5 Document the parameters, the response and the 20-todo default in `README.md`, and update `GET /todos` in `prd/02-features.md` and `prd/04-data-and-api.md` and the scope notes in `prd/01-overview.md`; verify they match the spec
- [x] 1.6 Run `bun run typecheck`, `lint`, `build` and `test:smoke`; verify all pass

## 2. Tests

- [x] 2.1 Cover every "Filter todos" and "Search todos" scenario over HTTP; verify they pass (AC1, AC2, AC7)
- [x] 2.2 Cover every "Sort todos" scenario over HTTP; verify they pass (AC3, AC4)
- [x] 2.3 Cover every "Page through todos" and "List and read todos" scenario over HTTP, including subtasks on a later page; verify they pass (AC5)
- [x] 2.4 Cover every "Validate list parameters" scenario over HTTP; verify they pass (AC6)
- [x] 2.5 Expect `page` and `limit` in the restart test in `tests/app-operation.test.ts`, the only existing check of the exact list body; verify it passes (AC8)
- [x] 2.6 Run `bun run test`; verify the whole suite passes (AC8)
