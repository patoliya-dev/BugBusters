# categories Specification

## Purpose

Categories let a user group todos. This capability covers creating, listing and deleting them through the REST API.

## Requirements

### Requirement: Create a category
`POST /categories` SHALL create a category from a required `name` and return 201 and the category with its `id` and `name`. The app SHALL set the id, as text, and never reuse it. Surrounding spaces SHALL be removed from the name before it is checked and saved.

#### Scenario: Valid name
- **WHEN** a client posts `{"name": "Work"}` to `/categories`
- **THEN** the response is 201 and the body is `{"id": "<id>", "name": "Work"}`

#### Scenario: Missing, null, non-text or blank name
- **WHEN** a client posts a category with no `name`, or with `null`, a number, `""` or only spaces
- **THEN** the response is 400 and `{"error": "Category name is required"}`

#### Scenario: Name already used
- **WHEN** "Work" exists and a client posts `{"name": " wORK "}`
- **THEN** the response is 409 and `{"error": "Category already exists"}`

#### Scenario: Invalid body
- **WHEN** a client posts a body that is not valid JSON, or is JSON but not an object
- **THEN** the response is 400 and `{"error": "Invalid request body"}`

### Requirement: List categories
`GET /categories` SHALL return 200 and `{"data": [...]}` with every category in the order they were created.

#### Scenario: Categories exist
- **WHEN** "Work" and then "Home" were created and a client gets `/categories`
- **THEN** the response is 200 and `data` holds "Work" then "Home"

#### Scenario: No categories
- **WHEN** no category exists and a client gets `/categories`
- **THEN** the response is 200 and `{"data": []}`

### Requirement: Delete a category
`DELETE /categories/{id}` SHALL delete an unused category and return 204 with no body. A category used by any todo MUST NOT be deleted.

#### Scenario: Unused category
- **WHEN** a client deletes a category no todo uses
- **THEN** the response is 204 and the category is no longer listed

#### Scenario: Category in use
- **WHEN** a client deletes a category that a todo uses
- **THEN** the response is 409 and `{"error": "Category is in use"}`, and the category remains

#### Scenario: Category no longer used
- **WHEN** the only todo using a category is deleted or has its `categoryId` cleared, and a client deletes the category
- **THEN** the response is 204

#### Scenario: Unknown category
- **WHEN** a client deletes a category id that does not exist
- **THEN** the response is 404 and `{"error": "Category not found"}`
