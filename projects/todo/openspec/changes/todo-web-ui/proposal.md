# Proposal

## Why
The app has a REST API but `/` shows only a heading. The user asked for a web UI so that everything the API does can be done in a browser (PRD milestones M3 and M4, features F7, F8 and F9).

## What Changes
- `/` becomes the todo screen: list, quick add, detail editing and delete, with loading, empty, no-match and failure states.
- The list has search, status, priority, category and overdue filters, sorting and paging.
- The completion ring shows subtask progress and marks a todo done. Subtasks are managed in the detail.
- A Categories dialog adds and deletes categories.
- The UI is keyboard operable, readable in light and dark, and fits 375px.
- No API path or response changes. `/todos` and `/categories` stay API routes; `/` is the only page.

## Dependencies
- `m2-subtasks-and-completion`: finished; its files are not changed here.
- KAN-2 (`kan-2-todo-list-query`) must be built first. This change relies on `GET /todos` accepting `status`, `priority`, `categoryId`, `search`, `overdue=true`, `sort` (`createdAt`, `dueDate`, `priority`), `order` (`asc`, `desc`), `page` (default 1) and `limit` (1 to 100, default 20), and returning `{data,total,page,limit}`.

## Assumptions
Query and list:
- Search, filters, sorting and paging are included although F7 predates KAN-2 and `prd/06-decisions.md` says the UI has none. Without paging, todos after the 20th would be hidden.
- `total` counts every matching todo, not just the page.
- The screen asks for `createdAt`, `asc` by default, to keep F7's creation order, 20 per page.
- Overdue means what KAN-2's `overdue=true` filter means: due before today (UTC) and not done.
- Search, filters, page and the open todo are not kept in the URL; a reload resets them.

Editing:
- Title, description, priority, due date and category are saved together with "Save changes". Status, subtasks and the ring save at once.
- Leaving unsaved edits asks first. Deleting a todo asks first; deleting a subtask or an unused category does not, as only F7's todo delete requires it.
- A completed ring is a button in both the row and the detail. The ring of a done todo is not a button; Status moves it out of done.
- Ticking the last subtask does not mark the todo done by itself.

Words not given by the PRD (all quoted in the specs) are ours.

## Capabilities

### New Capabilities
- `todo-screen`: finding, adding, editing and deleting todos in the browser.
- `completion-screen`: subtasks, the completion ring and the done rule in the browser.
- `categories-screen`: adding and deleting categories in the browser.
- `ui-accessibility`: keyboard, labels, contrast, motion and small-screen guarantees.

### Modified Capabilities
None.

## Impact
- Code: `app/page.tsx`, `app/globals.css`, new `components/` files and a browser API client in `lib/`.
- Development dependencies: component and browser test tools. `README.md`, `CATALOG.md` notes and `prd/06-decisions.md` are updated.
- Out of scope: API changes, login, bulk actions, drag and drop, a theme switch.
