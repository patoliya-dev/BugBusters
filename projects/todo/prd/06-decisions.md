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
- The UI offers search, filters, sorting and paging, because KAN-2 added them to the API. KAN-1 had ruled them out.
- KAN-1's "projects/<app-name>/" is `projects/todo/`.

## Open questions
None.
