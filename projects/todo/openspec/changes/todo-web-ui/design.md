# Design

## Context
`app/page.tsx` is a bare heading; only `button.tsx` exists in `components/ui`. Theme variables and the font are already in `app/globals.css`, and `ThemeProvider` follows the system. Look, sizes, motion and words come from `prd/07-design.md`. Vitest runs in the `node` environment against a built app.

## Goals / Non-Goals
**Goals:** one client screen over the existing HTTP API, with rules left to the API.
**Non-Goals:** a data-fetching or form library, server actions, new routes, URL state.

## Decisions
- **One page, no new routes.** `/` is a server page rendering a client `TodoApp`. Detail is client state, because a page under `/todos` would clash with the route handlers.
- **HTTP only.** `lib/api-client.ts` wraps `fetch` (`cache: "no-store"`), returns parsed data and throws an error with the API's message, or the unreachable message on network failure or a non-JSON error. It takes only types from `lib/todos.ts` and `lib/categories.ts` (`import type`), so SQLite never enters the browser bundle. Alternative, reading the database in the server page: rejected, as `prd/03-architecture.md` says the UI uses the same endpoints.
- **Refetch, no optimistic updates.** After each change, use the returned todo for the detail (refetch it after a 204 or an error) and refetch the list, since filters, sort and `total` are the server's. A refetch keeps the current rows visible; "Loading your todos…" is only for the first load.
- **Query state in one object**, always sending `sort`, `order` and `page`, and omitting unset filters and blank search. Search is debounced by 300ms. Each list request aborts the previous one. If `data` is empty and `total` > 0, go to the last page.
- **Draft separate from the saved todo.** Save sends only fields that differ; an empty description, date or category becomes `null`. A subtask or status response replaces the saved todo, not the draft.
- **Native date input.** Its value is empty when partly typed, so check `validity.badInput` before saving or a typo would clear the date.
- **No `maxLength` on titles.** It would cut text silently and counts emoji differently from the API.
- **Overdue** follows KAN-2's filter: `dueDate` before `new Date().toISOString().slice(0, 10)` and status not `DONE`. Format `dueDate` as a calendar date, never through the local time zone.
- **Ring** is an SVG with `stroke-dasharray` segments. Fill 180ms, closing 240ms, dialogs and phone detail 200ms; none on page load. In-progress uses `bg-progress`.
- **Focus** uses the full `--ring` colour; the current `outline-ring/50` is too faint.
- **Components:** shadcn/ui (base) dialog, alert dialog, input, textarea, checkbox, label; native `select`. App files: `todo-app`, `todo-filters`, `todo-list`, `todo-detail`, `subtask-list`, `completion-ring`, `categories-dialog`.
- **Tests:** Testing Library with jsdom, set per file, covers states and rules with `fetch` stubbed. Playwright covers real flows, 375px and keyboard use under a separate `test:e2e` script, so the one-command `test` in a fresh clone needs no browser download.

## Risks / Trade-offs
- KAN-2 may differ from the contract in `proposal.md` → task 1.1 checks it before any UI work.
- Refetching costs an extra request per change → fine for a local app.
- Two clients can edit the same todo; the last save wins per field, as in the API.
