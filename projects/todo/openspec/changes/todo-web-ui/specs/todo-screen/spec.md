# Spec Delta

## Purpose
The screen at `/` where a user finds, adds, edits and deletes todos in a browser, using the same API as any other client.

## ADDED Requirements

### Requirement: Page and API coexist
`/` SHALL serve the todo screen. `/todos`, `/categories` and the paths under them SHALL keep answering as the API, whatever the client accepts.

#### Scenario: Page
- **WHEN** a browser opens `/`
- **THEN** the page titled "Todos" is shown

#### Scenario: API path in a browser
- **WHEN** a browser opens `/todos` or `/categories`
- **THEN** the response is the API's JSON, not a page

### Requirement: List todos
The screen SHALL list todos, by default in creation order, each with its title, status, priority, due date, category name and subtask progress. Status and priority SHALL be written as words: "To do", "In progress", "Done"; "Low", "Medium", "High".

#### Scenario: Full row
- **WHEN** a todo is IN_PROGRESS, HIGH, due 2026-12-31, in category "Work", with 2 of 3 subtasks done
- **THEN** its row shows its title, "In progress", "High", "due 31 Dec 2026", "Work" and "2 of 3 done"

#### Scenario: Optional values missing
- **WHEN** a todo has no due date, category or subtasks
- **THEN** its row leaves them out and shows no empty label

#### Scenario: Overdue
- **WHEN** a todo that is not done is due before today (UTC)
- **THEN** its due date is in the error colour and preceded by the word "Overdue"

#### Scenario: Not overdue
- **WHEN** a todo is due today, or is done and was due yesterday
- **THEN** its due date has no overdue mark

### Requirement: Search, filter and sort
The user SHALL be able to search and to filter by status, priority, category and overdue, alone or combined, and to sort by created date, due date or priority in ascending or descending order. Any such change SHALL return to page 1.

#### Scenario: Combined
- **WHEN** the user searches "demo" and selects status "Done", priority "High", a category and overdue
- **THEN** only todos matching all of them according to the API are listed

#### Scenario: Sort
- **WHEN** the user picks "Due date" and "Descending"
- **THEN** the list is in the API's order for `sort=dueDate&order=desc`

#### Scenario: Spaces only
- **WHEN** the search box holds only spaces
- **THEN** the list is the same as with no search

#### Scenario: Slow earlier answer
- **WHEN** the answer to an earlier search arrives after the answer to a later one
- **THEN** the list keeps showing the later one

### Requirement: Page through todos
When more todos match than fit on one page of 20, the screen SHALL show the range and total with "Previous" and "Next". Every matching todo SHALL be reachable.

#### Scenario: Twenty-one todos
- **WHEN** 21 todos match and the user presses "Next"
- **THEN** the 21st todo is shown with "21 to 21 of 21", "Next" is disabled and "Previous" is enabled

#### Scenario: One page
- **WHEN** 20 or fewer todos match
- **THEN** "Previous" and "Next" are not shown

#### Scenario: Page disappears
- **WHEN** the only todo on the last page is deleted or stops matching and earlier pages exist
- **THEN** the new last page is shown

### Requirement: List states
The list SHALL show distinct loading, empty, no-match and failed states, each saying what is happening or what to do next.

#### Scenario: Loading
- **WHEN** the first list has not arrived
- **THEN** "Loading your todos…" is shown, not the empty state

#### Scenario: Empty
- **WHEN** there are no todos and no search or filter is set
- **THEN** "No todos yet. Add your first one above." is shown

#### Scenario: No matches
- **WHEN** a search or filter is set and nothing matches
- **THEN** "No todos match your search and filters." is shown with a "Clear search and filters" button that resets them and lists all todos

#### Scenario: Failed to load
- **WHEN** the list cannot be loaded
- **THEN** "Couldn't load your todos. Check that the app is running, then try again." is shown with a "Try again" button that loads it again

### Requirement: Add a todo
The user SHALL be able to add a todo with only a title, using the "Add todo" button or Enter. After success the title box SHALL be cleared, the list refreshed, and `Added "<title>"` shown with an "Open" button, because the todo can be on another page or filtered out.

#### Scenario: Title only
- **WHEN** the user types "Prepare demo" and presses Enter
- **THEN** the todo is created with the API's defaults, and "Open" shows its detail

#### Scenario: Rejected title
- **WHEN** the user adds an empty title, one of only spaces, or one of 101 characters
- **THEN** `Title is required`, or for the last `Title must be 100 characters or less`, appears by the title box and the typed text is kept

#### Scenario: Pressed twice
- **WHEN** the user submits again before the first answer arrives
- **THEN** only one todo is created

### Requirement: Open and edit a todo
Opening a todo SHALL show its detail beside the list, or over it on a phone with a "Back" button. The user SHALL be able to edit title, description, priority, due date and category and save them with "Save changes", and to change status, which saves at once. Description, due date and category SHALL be clearable.

#### Scenario: Save
- **WHEN** the user changes the title and priority and saves
- **THEN** only those fields are sent, and the detail and the list show the new values

#### Scenario: Clear optional fields
- **WHEN** the user empties the description, clears the due date, picks "No category" and saves
- **THEN** all three are null in the API

#### Scenario: Incomplete date
- **WHEN** the due date is only partly typed and the user saves
- **THEN** `Invalid due date. Use YYYY-MM-DD` appears by the field, nothing is sent and the stored date is unchanged

#### Scenario: Todo no longer matches
- **WHEN** a saved change means the open todo no longer matches the filters
- **THEN** it leaves the list and its detail stays open

### Requirement: Protect unsaved edits
Typed edits SHALL NOT be lost silently.

#### Scenario: Leave with unsaved edits
- **WHEN** the user opens another todo or goes back with unsaved edits
- **THEN** a dialog offers "Discard changes" and "Keep editing", and only the first loses them

#### Scenario: Other change while editing
- **WHEN** the user changes status or a subtask while other fields have unsaved edits
- **THEN** that change is saved and the unsaved edits are kept

### Requirement: Delete a todo
The user SHALL be able to delete a todo after confirming in a dialog that names it.

#### Scenario: Confirm
- **WHEN** the user presses "Delete todo" and confirms with "Delete todo"
- **THEN** the todo is deleted, its detail closes and the list refreshes

#### Scenario: Cancel
- **WHEN** the user presses "Cancel" or Escape
- **THEN** nothing is deleted and the detail stays open

### Requirement: Errors next to their action
An error from any action on the screen SHALL appear next to the action that caused it with the API's message, keep typed text, and clear when that action next succeeds. If the app cannot be reached, the message SHALL be "Couldn't reach the app. Check that it is running, then try again."

#### Scenario: API error
- **WHEN** saving a todo is rejected
- **THEN** the API's message appears by "Save changes" or the field concerned, and all typed values are kept

#### Scenario: App unreachable
- **WHEN** the app cannot be reached while saving
- **THEN** the unreachable message appears by "Save changes" and typed values are kept

#### Scenario: Deleted elsewhere
- **WHEN** the user acts on a todo that another client has deleted
- **THEN** `Todo not found` appears by the action and the list refreshes
