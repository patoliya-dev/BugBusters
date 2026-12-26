# Spec Delta

## Purpose
Subtasks split a todo into steps. This capability covers adding, changing and deleting them through the REST API, and what is allowed once the todo is done.

## ADDED Requirements

### Requirement: Add a subtask
`POST /todos/{id}/subtasks` SHALL add a subtask from a required `title` and return 201 and the todo. A subtask SHALL be returned in the todo's `subtasks` as `id`, `title` and `done`, in the order they were created. Ids SHALL be text, set by the app and never reused. A new subtask SHALL be not done; `done`, `id` and unknown fields SHALL be ignored when sent.

#### Scenario: Valid title
- **WHEN** a client posts `{"title": "Draft slides"}` to a todo's subtasks
- **THEN** the response is 201 and the todo, whose `subtasks` end with `{"id": "<id>", "title": "Draft slides", "done": false}`

#### Scenario: Several subtasks
- **WHEN** two subtasks were added, the first was later changed, and a client gets the todo or lists todos
- **THEN** each todo holds its own subtasks in creation order

#### Scenario: Ignored fields
- **WHEN** a client posts a valid title with `done` true and an `id`
- **THEN** the response is 201 and the subtask has the app's own id and `done` false

### Requirement: Change a subtask
`PATCH /todos/{id}/subtasks/{subtaskId}` SHALL change only the `title` or `done` sent and return 200 and the todo. A rejected change MUST leave the todo and its subtasks as they were.

#### Scenario: Change done
- **WHEN** a client patches a subtask with `{"done": true}`
- **THEN** the response is 200 and only that subtask's `done` and the todo's `updatedAt` differ

#### Scenario: Change title
- **WHEN** a client patches a subtask with `{"title": "Draft the slides"}`
- **THEN** the response is 200 and only that subtask's `title` and the todo's `updatedAt` differ

#### Scenario: Rejected change
- **WHEN** a client patches a subtask with a valid title and a non-boolean `done`
- **THEN** the response is 400 and the todo is unchanged

### Requirement: Delete a subtask
`DELETE /todos/{id}/subtasks/{subtaskId}` SHALL delete the subtask and return 204 with no body.

#### Scenario: Existing subtask
- **WHEN** a client deletes one of two subtasks
- **THEN** the response is 204 and the todo holds only the other one

### Requirement: Subtask changes update the todo
Adding, changing or deleting a subtask SHALL update the todo's `updatedAt`, including a change with an empty object.

#### Scenario: Each kind of change
- **WHEN** a client adds, changes or deletes a subtask
- **THEN** the todo's `updatedAt` is later than before and its `createdAt` is the same

### Requirement: Validate subtasks
Subtask titles SHALL follow the todo title rules. Invalid input SHALL return 400 and `{"error": "<message>"}`.

#### Scenario: Title missing or empty
- **WHEN** an add has no `title`, or an add or change sends `title` as `null`, a non-text value, `""` or only spaces
- **THEN** the message is `Title is required`

#### Scenario: Title length
- **WHEN** a client sends a subtask title of 100 characters, and another of 101
- **THEN** the first is accepted and the second gives `Title must be 100 characters or less`

#### Scenario: Invalid body
- **WHEN** a client sends a body that is not valid JSON, JSON that is not an object, or a change with a `done` that is not true or false
- **THEN** the message is `Invalid request body`

### Requirement: A done todo keeps its subtasks closed
A `DONE` todo MUST NOT get a new subtask or have a subtask reopened; both SHALL return 409 and `{"error": "Todo is already done"}`. Renaming and deleting its subtasks SHALL be allowed.

#### Scenario: Add to a done todo
- **WHEN** a client adds a valid subtask to a `DONE` todo
- **THEN** the response is 409 and `{"error": "Todo is already done"}`, and no subtask is added

#### Scenario: Reopen on a done todo
- **WHEN** a client sets `done` to false on a subtask of a `DONE` todo
- **THEN** the response is 409 and `{"error": "Todo is already done"}`, and the subtask stays done

#### Scenario: Moved out of done first
- **WHEN** a `DONE` todo is set to IN_PROGRESS and a client then adds a subtask and reopens another
- **THEN** both succeed

#### Scenario: Rename and delete on a done todo
- **WHEN** a client renames a subtask of a `DONE` todo, sends `done` true again, or deletes a subtask
- **THEN** each succeeds and the todo stays `DONE`

### Requirement: Subtask error order
When several errors apply, the app SHALL report an unknown todo first, then an unknown subtask, then an invalid body, then an invalid title, then an invalid `done`, then the 409.

#### Scenario: Unknown todo
- **WHEN** a client adds, changes or deletes a subtask under a todo id that does not exist, even with an invalid body
- **THEN** the response is 404 and `{"error": "Todo not found"}`

#### Scenario: Unknown subtask
- **WHEN** a client changes or deletes a subtask id that does not exist or belongs to another todo, even with an invalid body
- **THEN** the response is 404 and `{"error": "Subtask not found"}`

#### Scenario: Invalid title on a done todo
- **WHEN** a client adds a subtask with a blank title to a `DONE` todo
- **THEN** the response is 400 and `{"error": "Title is required"}`
