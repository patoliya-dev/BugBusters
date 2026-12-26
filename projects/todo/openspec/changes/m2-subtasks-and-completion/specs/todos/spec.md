# Spec Delta

## MODIFIED Requirements

### Requirement: Change a todo
`PATCH /todos/{id}` SHALL change only the fields sent, update `updatedAt`, and return 200 and the todo. `null` SHALL clear `description`, `dueDate` or `categoryId`. An empty object SHALL succeed and update `updatedAt`. A todo MUST NOT be set to `DONE` while any of its subtasks is not done. A rejected change MUST leave the todo as it was.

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

#### Scenario: Done with open subtasks
- **WHEN** a client patches `{"status": "DONE"}` on a todo with a subtask that is not done
- **THEN** the response is 409 and `{"error": "Complete all subtasks first"}`, and the todo is unchanged

#### Scenario: Done with no open subtasks
- **WHEN** a client patches `{"status": "DONE"}` on a todo whose subtasks are all done, or that has none
- **THEN** the response is 200 and `status` is "DONE"

### Requirement: Delete a todo
`DELETE /todos/{id}` SHALL delete the todo and its subtasks and return 204 with no body.

#### Scenario: Existing todo
- **WHEN** a client deletes a todo
- **THEN** the response is 204, and getting it returns 404 and `{"error": "Todo not found"}`

#### Scenario: Todo with subtasks
- **WHEN** a client deletes a todo that has subtasks, open or done
- **THEN** the response is 204, and changing one of its subtasks returns 404 and `{"error": "Todo not found"}`

### Requirement: Error order
When several errors apply, the app SHALL report an unknown todo (404) first, then an invalid body, then the first invalid field in the order title, description, status, priority, dueDate, categoryId, then the 409.

#### Scenario: Unknown todo
- **WHEN** a client gets, patches or deletes a todo id that does not exist, even with an invalid body
- **THEN** the response is 404 and `{"error": "Todo not found"}`

#### Scenario: Several invalid fields
- **WHEN** a client posts a blank title and an invalid status
- **THEN** the response is 400 and `{"error": "Title is required"}`

#### Scenario: Invalid field and open subtasks
- **WHEN** a client patches a todo that has an open subtask with status "DONE" and an invalid due date
- **THEN** the response is 400 and `{"error": "Invalid due date. Use YYYY-MM-DD"}`
