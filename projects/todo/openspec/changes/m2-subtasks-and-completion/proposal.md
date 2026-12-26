# Proposal

## Why
Todos cannot yet be split into steps, and nothing stops a todo from being marked done while work remains. Milestone M2 of the approved PRD adds subtasks and the completion rules, which finishes KAN-1.

## What Changes
- Add the subtask endpoints: add, change, delete. Todos return their real subtasks.
- A todo cannot be set to `DONE` while any subtask is open.
- A `DONE` todo cannot get a new subtask or have one reopened.
- Deleting a todo also deletes its subtasks.

Not in this change: the web UI (M3, M4).

## Capabilities

### New Capabilities
- `subtasks`: adding, changing and deleting the subtasks of a todo, and what a done todo allows.

### Modified Capabilities
- `todos`: changing a todo to `DONE` is checked against its subtasks, deleting a todo removes its subtasks, and the error order covers 409.

## Impact
- New route handlers under `/todos/{id}/subtasks`, a new table, and changes to `lib/todos.ts`. Databases made by M1 keep working.
- PRD features: F3 and the rest of F4 and F5.
