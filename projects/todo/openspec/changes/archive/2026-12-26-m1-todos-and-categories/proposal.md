# Proposal

## Why
The project has a scaffold but no behaviour. Milestone M1 of the approved PRD delivers the smallest working version: todos and categories managed through the REST API of KAN-1, kept between restarts.

## What Changes
- Add the category endpoints: create, list, delete.
- Add the todo endpoints: create, list, get, change, delete.
- Add the validation and error messages these endpoints need, and the rule that a category in use cannot be deleted.
- Store data in a local SQLite file that is created on first start.

Not in this change: subtask endpoints and the completion rules (M2), and the web UI (M3, M4). Every todo returns an empty `subtasks` list until M2.

## Capabilities

### New Capabilities
- `categories`: creating, listing and deleting categories.
- `todos`: creating, listing, reading, changing and deleting todos.
- `app-operation`: installing, starting and testing the app, and keeping its data.

### Modified Capabilities

## Impact
- New route handlers for `/categories` and `/todos`, new modules in `lib/`, and tests.
- Uses `better-sqlite3`, already installed. PRD features: F1, F2, F6, and parts of F4 and F5.
