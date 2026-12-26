# Decisions

## User's answers
- Request: `/new-project` with KAN-1.
- Project name: "todo".
- Scope: "API and web UI".
- Tech stack: "Next.js full-stack".
- Design: "Pick for me".
- Can `POST /todos` include subtasks? "No, ignore them".

## Assumptions
Assumptions about behaviour are marked in `02-features.md` and `04-data-and-api.md`; technical ones in `03-architecture.md`.
- The whole look in `07-design.md` is an assumption.
- The UI offers no search, filters or pagination, because KAN-1 rules them out for the app.
- KAN-1's "projects/<app-name>/" is `projects/todo/`.

## Open questions
None.
