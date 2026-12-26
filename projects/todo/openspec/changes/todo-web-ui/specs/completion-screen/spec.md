# Spec Delta

## Purpose
How the browser UI manages subtasks and makes visible the rule that a todo cannot be done until all its subtasks are.

## ADDED Requirements

### Requirement: Completion ring
Each todo SHALL have a ring in its row and detail with one segment per subtask, filled when that subtask is done. Above 12 subtasks it SHALL be one continuous arc showing the share done. The progress SHALL also be available as text.

#### Scenario: Segments
- **WHEN** a todo has 3 subtasks and 2 are done
- **THEN** its ring has 3 segments, 2 filled

#### Scenario: Limit
- **WHEN** one todo has 12 subtasks and another 13
- **THEN** the first ring has 12 segments and the second one continuous arc

### Requirement: Mark done with the ring
The ring SHALL be a button named `Mark "<title>" done` only when the todo is not done and has no open subtask. Pressing it SHALL set the status to DONE.

#### Scenario: Ready
- **WHEN** the user presses the ring of a todo with no subtasks, or with all of them done
- **THEN** the todo becomes "Done"

#### Scenario: Open subtasks
- **WHEN** a todo has an open subtask
- **THEN** its ring is not a button

#### Scenario: Last subtask ticked
- **WHEN** the user ticks the last open subtask
- **THEN** the ring closes and becomes the button, and the status does not change by itself

#### Scenario: Already done
- **WHEN** a todo is done
- **THEN** its ring is full and not a button

### Requirement: Manage subtasks
The user SHALL be able to add, rename, tick, untick and delete subtasks in the detail. Each change SHALL save at once and update the ring, the count and the list.

#### Scenario: Each change
- **WHEN** the user adds, renames, ticks, unticks or deletes a subtask
- **THEN** the API holds the change and the detail and row show it

#### Scenario: Rejected title
- **WHEN** the user adds or renames with an empty title, only spaces, or 101 characters
- **THEN** the API's message appears by that box and the typed text is kept

#### Scenario: Cancel a rename
- **WHEN** the user presses Escape while renaming
- **THEN** the old title is shown and nothing is sent

### Requirement: Explain what blocks done
While a todo has open subtasks, its detail SHALL say how many remain and its Status field MUST NOT offer "Done".

#### Scenario: Two open
- **WHEN** two subtasks are open
- **THEN** "Finish 2 more subtasks to mark this done." is shown and Status offers only "To do" and "In progress"

#### Scenario: One open
- **WHEN** one subtask is open
- **THEN** "Finish 1 more subtask to mark this done." is shown

#### Scenario: Subtask added elsewhere
- **WHEN** the user marks a todo done after another client added an open subtask
- **THEN** `Complete all subtasks first` appears by the action and the detail shows the current subtasks

### Requirement: Done todo keeps subtasks closed
On a done todo, adding or unticking a subtask SHALL be unavailable and "Move this out of done to add or reopen subtasks." SHALL be shown. Renaming and deleting subtasks SHALL stay available.

#### Scenario: Done
- **WHEN** the user opens a done todo
- **THEN** the add box and ticks are disabled, the explanation is shown, and a subtask can be renamed or deleted

#### Scenario: Moved out of done
- **WHEN** the user sets its Status to "In progress"
- **THEN** adding and unticking are available and the explanation is gone
