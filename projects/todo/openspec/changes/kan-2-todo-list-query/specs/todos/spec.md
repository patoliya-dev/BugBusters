# Spec Delta

## MODIFIED Requirements

### Requirement: List and read todos
`GET /todos` SHALL return 200 and `{"data": [...], "total": n, "page": n, "limit": n}`, where `total` is the number of matching todos across all pages, and `page` and `limit` are the numbers used. Without query parameters it SHALL match every todo and return the first 20 in the order they were created. Unknown parameters SHALL be ignored, and the first value SHALL be used when a parameter is repeated. `GET /todos/{id}` SHALL return 200 and the todo.

#### Scenario: Todos exist
- **WHEN** three todos were created, the first was later changed, and a client gets `/todos`
- **THEN** the response is 200, `data` holds them in creation order, `total` is 3, `page` is 1 and `limit` is 20

#### Scenario: No todos
- **WHEN** no todo exists and a client gets `/todos`
- **THEN** the response is 200 and `{"data": [], "total": 0, "page": 1, "limit": 20}`

#### Scenario: Read one
- **WHEN** a client gets an existing todo by id
- **THEN** the response is 200 and the todo

#### Scenario: Unknown and repeated parameters
- **WHEN** a client gets `/todos?color=red&status=TODO&status=DONE`
- **THEN** the response is 200 and holds only the `TODO` todos

## ADDED Requirements

### Requirement: Filter todos
`GET /todos` SHALL return only the todos that match every filter sent:
- `status`: TODO, IN_PROGRESS or DONE, in any letter case
- `priority`: LOW, MEDIUM or HIGH, in any letter case
- `categoryId`: todos in that category
- `overdue`: `true` keeps todos with a due date before today (UTC) that are not `DONE`; `false` has no effect

#### Scenario: Status or priority alone
- **WHEN** a client gets `/todos?status=in_progress`, and then `/todos?priority=High`
- **THEN** the first returns only `IN_PROGRESS` todos and the second only `HIGH` todos

#### Scenario: Category alone
- **WHEN** a client filters by the id of a category that some todos use
- **THEN** only the todos in that category are returned

#### Scenario: Unknown category
- **WHEN** a client sends a `categoryId` that is not the id of an existing category, such as `999999`, `abc` or an empty value
- **THEN** the response is 200, `data` is `[]` and `total` is 0

#### Scenario: Overdue
- **WHEN** todos are due yesterday (UTC) with each status, today, tomorrow and never, and a client gets `/todos?overdue=true`
- **THEN** only the `TODO` and `IN_PROGRESS` todos due yesterday are returned

#### Scenario: Overdue false
- **WHEN** a client gets `/todos?overdue=false`
- **THEN** the result is the same as without `overdue`

#### Scenario: Several filters
- **WHEN** a client sends `status`, `priority`, `categoryId`, `search` and `overdue=true` together
- **THEN** only todos that match all of them are returned, and `total` counts only those

#### Scenario: Filters that exclude each other
- **WHEN** a client gets `/todos?status=DONE&overdue=true`
- **THEN** the response is 200, `data` is `[]` and `total` is 0

### Requirement: Search todos
`GET /todos` SHALL accept `search` as one more filter and return only todos with that text in the title or description, in any letter case, including non-English letters. Surrounding spaces SHALL be removed from the text, every character SHALL be matched literally, and empty text SHALL NOT filter.

#### Scenario: Search title and description
- **WHEN** one todo has "Demo" in its title, another has "demo" in its description, a third has neither and no description, and a client searches for `DEMO`
- **THEN** only the first two are returned

#### Scenario: Search non-English letters
- **WHEN** a todo is titled "Été" and a client searches for `éTÉ`
- **THEN** the todo is returned

#### Scenario: Search special characters
- **WHEN** todos are titled "50% off" and "50 off", and a client searches for `50%`
- **THEN** only "50% off" is returned, and `_` and `\` are matched literally in the same way

#### Scenario: Blank search
- **WHEN** a client sends `search` empty or as only spaces
- **THEN** the response is 200 and the list is not filtered by text

### Requirement: Sort todos
`GET /todos` SHALL sort by `sort`, one of `createdAt` (default), `dueDate` or `priority`, in the direction `order`, one of `asc` (default) or `desc`. Priority SHALL sort LOW, MEDIUM, HIGH in `asc` order. Todos without a due date SHALL come last when sorting by `dueDate`, in both orders. Ties SHALL stay in the order they were created, in both orders.

#### Scenario: Newest first
- **WHEN** a client gets `/todos?order=desc`, or `/todos?sort=createdAt&order=desc`
- **THEN** the todos are returned from the last created to the first

#### Scenario: Priority
- **WHEN** todos of each priority exist and a client sorts by `priority` in `asc` and then `desc` order
- **THEN** the first gives LOW, MEDIUM, HIGH and the second HIGH, MEDIUM, LOW

#### Scenario: Due date
- **WHEN** todos with and without due dates exist and a client sorts by `dueDate` in `asc` and then `desc` order
- **THEN** the first gives the earliest date first and the second the latest date first, and both end with the todos that have no due date

#### Scenario: Ties
- **WHEN** several todos share a priority or due date, or have no due date, and a client sorts by that field in either order
- **THEN** the tied todos are in the order they were created

### Requirement: Page through todos
`GET /todos` SHALL return the page `page`, from 1 (default 1), of `limit` todos, from 1 to 100 (default 20), after filtering and sorting.

#### Scenario: Example from KAN-2
- **WHEN** 12 `TODO` todos with `HIGH` priority exist among others, and a client gets `/todos?status=TODO&priority=HIGH&sort=dueDate&page=1&limit=10`
- **THEN** the response is 200 with the 10 of them due first, `total` 12, `page` 1 and `limit` 10

#### Scenario: Default limit
- **WHEN** 21 todos exist and a client gets `/todos`, and then `/todos?page=2`
- **THEN** the first returns the first 20 todos and the second the last one, both with `total` 21

#### Scenario: All pages
- **WHEN** 5 todos exist and a client gets pages 1, 2 and 3 with `limit=2`
- **THEN** they hold 2, 2 and 1 todos, each todo appears once in list order, and `total` is 5 on each

#### Scenario: Past the end
- **WHEN** a client gets a page past the last one, including page 9007199254740991 with `limit=100`
- **THEN** the response is 200, `data` is `[]`, `total` is still the number of matching todos and `page` is the page sent

#### Scenario: Limit boundaries
- **WHEN** a client sends `limit=1`, and then `limit=100`
- **THEN** both return 200, with at most that many todos

### Requirement: Validate list parameters
`GET /todos` SHALL reject an invalid parameter value with 400 and `{"error": "<message>"}`. `overdue`, `sort` and `order` values SHALL match exactly, including letter case. `page` and `limit` SHALL be written in digits only, and `page` SHALL be at most 9007199254740991. When several values are invalid, the first SHALL be reported in the order status, priority, overdue, sort, order, page, limit.

#### Scenario: Invalid status
- **WHEN** a client sends `status` as `OPEN` or empty
- **THEN** the message is `Invalid status. Allowed values: TODO, IN_PROGRESS, DONE`

#### Scenario: Invalid priority
- **WHEN** a client sends `priority` as `URGENT` or empty
- **THEN** the message is `Invalid priority. Allowed values: LOW, MEDIUM, HIGH`

#### Scenario: Invalid overdue
- **WHEN** a client sends `overdue` as `yes`, `1`, `TRUE` or empty
- **THEN** the message is `Invalid overdue. Allowed values: true, false`

#### Scenario: Invalid sort
- **WHEN** a client sends `sort` as `title`, `duedate` or empty
- **THEN** the message is `Invalid sort. Allowed values: createdAt, dueDate, priority`

#### Scenario: Invalid order
- **WHEN** a client sends `order` as `up`, `DESC` or empty
- **THEN** the message is `Invalid order. Allowed values: asc, desc`

#### Scenario: Invalid page
- **WHEN** a client sends `page` as `0`, `-1`, `1.5`, `1e1`, `abc`, `9007199254740992` or empty
- **THEN** the message is `Invalid page. Use a number from 1`

#### Scenario: Invalid limit
- **WHEN** a client sends `limit` as `0`, `101`, `-1`, `1.5`, `abc` or empty
- **THEN** the message is `Invalid limit. Use a number from 1 to 100`

#### Scenario: Several invalid values
- **WHEN** a client gets `/todos?limit=0&sort=title&status=OPEN`
- **THEN** the message is `Invalid status. Allowed values: TODO, IN_PROGRESS, DONE`
