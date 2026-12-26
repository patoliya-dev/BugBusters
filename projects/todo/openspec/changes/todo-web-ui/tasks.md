# Tasks

## 1. Base
- [x] 1.1 Confirm KAN-2 is built and `GET /todos` matches the contract in `proposal.md`; verify with curl, and stop and report any difference
- [x] 1.2 Add the shadcn/ui components from `design.md` and full-colour focus; verify `typecheck` and `lint` pass
- [x] 1.3 Add `lib/api-client.ts`; verify `build` passes and no server module is in the browser bundle

## 2. Todo screen (F7)
- [x] 2.1 Build `/` with the list, rows, overdue mark and loading, empty and failed states; verify each state in a browser, and that `/todos` still returns JSON
- [x] 2.2 Add search, filters, sorting, paging and the no-match state; verify with 21 or more todos
- [x] 2.3 Add quick add with its result message and errors; verify valid, blank and 101-character titles
- [x] 2.4 Add the detail: edit, clear, status, unsaved-edit guard, phone view with "Back"; verify saved values with curl
- [x] 2.5 Add delete with confirmation, and errors next to every action; verify confirm, cancel and app stopped

## 3. Subtasks and categories (F8)
- [x] 3.1 Add the completion ring to rows and detail with its button and motion; verify 0, 3, 12 and 13 subtasks
- [x] 3.2 Add subtask add, rename, tick, untick and delete with the open and done explanations; verify each against `specs/completion-screen/spec.md`
- [x] 3.3 Add the Categories dialog; verify add, duplicate, delete unused, in use and currently filtered

## 4. Accessibility and docs (F9)
- [ ] 4.1 Check keyboard, focus return, labels, announcements, both themes, reduced motion and 375px; verify against `specs/ui-accessibility/spec.md`
- [ ] 4.2 Update `README.md` (UI, `test:e2e`), the `CATALOG.md` notes and the "no search, filters or pagination" line in `prd/06-decisions.md`; verify the commands run as written
- [ ] 4.3 Run `typecheck`, `lint`, `build` and `test:smoke`; verify all pass

## 5. Tests
- [ ] 5.1 Set up component tests (Testing Library, jsdom per file) and Playwright under `test:e2e` with a temporary database; verify existing tests still pass
- [ ] 5.2 Cover every scenario in `specs/todo-screen/spec.md`; verify they pass
- [ ] 5.3 Cover every scenario in `specs/completion-screen/spec.md`; verify they pass
- [ ] 5.4 Cover every scenario in `specs/categories-screen/spec.md`; verify they pass
- [ ] 5.5 Cover `specs/ui-accessibility/spec.md`: keyboard flow, focus, 375px and reduced motion in Playwright, contrast of the theme colour pairs in Vitest; verify they pass
- [ ] 5.6 Run `bun run test` and `bun run test:e2e`; verify both pass
