# todos Specification

## Purpose

Todos are the pieces of work a user tracks. This capability covers creating, listing, reading, changing and deleting them through the REST API.

## Requirements

### Requirement: Todo representation
A todo SHALL be returned as `id`, `title`, `description`, `status`, `priority`, `dueDate`, `categoryId`, `subtasks`, `createdAt` and `updatedAt`. Ids SHALL be text, set by the app and never reused. Unset optional fields SHALL be `null`. `createdAt` and `updatedAt` SHALL be ISO 8601 UTC times with milliseconds, set by the app.

#### Scenario: Example from KAN-1
- **WHEN** a client posts `{"title": "Prepare demo", "priority": "HIGH", "dueDate": "2026-12-31"}` to `/todos`
- **THEN** the response is 201 with that title, priority and due date, a text `id`, `description` null, `status` "TODO", `categoryId` null, `subtasks` `[]`, and equal `createdAt` and `updatedAt`

### Requirement: Create a todo
`POST /todos` SHALL create a todo and return 201 and the todo. Fields not sent SHALL get their defaults: `status` TODO, `priority` MEDIUM, `subtasks` empty, and `null` for `description`, `dueDate` and `categoryId`. Fields set by the app, `subtasks` and unknown fields SHALL be ignored when sent.

#### Scenario: Only a title
- **WHEN** a client posts `{"title": "Buy milk"}`
- **THEN** the response is 201 with `status` "TODO", `priority` "MEDIUM", `subtasks` `[]` and the other optional fields null

#### Scenario: All fields
- **WHEN** a client posts a title, description, status, priority, due date and existing category id
- **THEN** the response is 201 and holds the values sent

#### Scenario: Ignored fields
- **WHEN** a client posts a valid title with `id`, `createdAt`, `subtasks` and an unknown field
- **THEN** the response is 201, the app's own `id` and `createdAt` are used, `subtasks` is `[]` and the unknown field is absent

### Requirement: List and read todos
`GET /todos` SHALL return 200 and `{"data": [...], "total": n}` with every todo in the order they were created, where `total` is the number of todos. `GET /todos/{id}` SHALL return 200 and the todo.

#### Scenario: Todos exist
- **WHEN** three todos were created, the first was later changed, and a client gets `/todos`
- **THEN** the response is 200, `data` holds them in creation order and `total` is 3

#### Scenario: No todos
- **WHEN** no todo exists and a client gets `/todos`
- **THEN** the response is 200 and `{"data": [], "total": 0}`

#### Scenario: Read one
- **WHEN** a client gets an existing todo by id
- **THEN** the response is 200 and the todo

### Requirement: Change a todo
`PATCH /todos/{id}` SHALL change only the fields sent, update `updatedAt`, and return 200 and the todo. `null` SHALL clear `description`, `dueDate` or `categoryId`. An empty object SHALL succeed and update `updatedAt`. A rejected change MUST leave the todo as it was.

#### Scenario: One field sent
- **WHEN** a client patches a todo with `{"status": "IN_PROGRESS"}`
- **THEN** the response is 200, only `status` and `updatedAt` differ, and `updatedAt` is later than before

#### Scenario: Clear optional fields
- **WHEN** a client patches `{"description": null, "dueDate": null, "categoryId": null}`
- **THEN** the response is 200 and the three fields are null

#### Scenario: Empty change
- **WHEN** a client patches with `{}`
- **THEN** the response is 200 and only `updatedAt` differs

#### Scenario: Rejected change
- **WHEN** a client patches with a valid title and an invalid status
- **THEN** the response is 400 and the stored todo is unchanged

### Requirement: Delete a todo
`DELETE /todos/{id}` SHALL delete the todo and return 204 with no body.

#### Scenario: Existing todo
- **WHEN** a client deletes a todo
- **THEN** the response is 204, and getting it returns 404 and `{"error": "Todo not found"}`

### Requirement: Validate todo fields
Create and change SHALL reject invalid fields with 400 and `{"error": "<message>"}`. Titles SHALL have surrounding spaces removed before they are checked and saved.

#### Scenario: Title missing or empty
- **WHEN** a create has no `title`, or a create or change sends `title` as `null`, a non-text value, `""` or only spaces
- **THEN** the message is `Title is required`

#### Scenario: Title length
- **WHEN** a client sends a title of 100 characters, and another of 101
- **THEN** the first is accepted and the second gives `Title must be 100 characters or less`

#### Scenario: Invalid status
- **WHEN** a client sends `status` as anything but TODO, IN_PROGRESS or DONE, including `null` and lower case
- **THEN** the message is `Invalid status. Allowed values: TODO, IN_PROGRESS, DONE`

#### Scenario: Invalid priority
- **WHEN** a client sends `priority` as anything but LOW, MEDIUM or HIGH, including `null` and lower case
- **THEN** the message is `Invalid priority. Allowed values: LOW, MEDIUM, HIGH`

#### Scenario: Invalid due date
- **WHEN** a client sends `dueDate` as `31-12-2026`, `2026-02-30`, `2026-1-5`, `""` or a number
- **THEN** the message is `Invalid due date. Use YYYY-MM-DD`

#### Scenario: Unknown category
- **WHEN** a client sends a `categoryId` that is not the id of an existing category
- **THEN** the message is `Category does not exist`

#### Scenario: Invalid body
- **WHEN** a client sends a body that is not valid JSON, JSON that is not an object, or a non-text, non-null `description`
- **THEN** the message is `Invalid request body`

### Requirement: Error order
When several errors apply, the app SHALL report an unknown todo (404) first, then an invalid body, then the first invalid field in the order title, description, status, priority, dueDate, categoryId.

#### Scenario: Unknown todo
- **WHEN** a client gets, patches or deletes a todo id that does not exist, even with an invalid body
- **THEN** the response is 404 and `{"error": "Todo not found"}`

#### Scenario: Several invalid fields
- **WHEN** a client posts a blank title and an invalid status
- **THEN** the response is 400 and `{"error": "Title is required"}`

### Requirement: Unexpected failures
An unexpected failure in any endpoint SHALL return 500 and `{"error": "Internal server error"}` and MUST NOT reveal internal details.

#### Scenario: Storage fails
- **WHEN** storage cannot be used and a client calls an endpoint
- **THEN** the response is 500 and `{"error": "Internal server error"}`
