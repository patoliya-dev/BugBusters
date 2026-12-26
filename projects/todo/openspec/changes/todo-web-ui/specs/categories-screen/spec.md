# Spec Delta

## Purpose
How a user sees, adds and deletes the categories that todos can be put in, from the browser.

## ADDED Requirements

### Requirement: Manage categories
A "Categories" button SHALL open a dialog that lists all categories and lets the user add and delete them. Changes SHALL appear at once in the todo's category choice and the category filter.

#### Scenario: Add
- **WHEN** the user adds "Work"
- **THEN** it is listed, the name box is cleared, and it can be chosen for a todo and in the filter

#### Scenario: Rejected name
- **WHEN** the user adds an empty name, only spaces, or "work" when "Work" exists
- **THEN** `Category name is required`, or for the last `Category already exists`, appears by the name box and the typed text is kept

#### Scenario: Delete unused
- **WHEN** the user deletes a category no todo uses
- **THEN** it is gone from the dialog, the choice and the filter

#### Scenario: Delete in use
- **WHEN** the user deletes a category a todo uses
- **THEN** `Category is in use` appears by that category and it stays

#### Scenario: Delete the filtered category
- **WHEN** the deleted category is the one selected in the filter
- **THEN** the category filter returns to all categories

### Requirement: Category states
The dialog SHALL say what to do when there are no categories or they cannot be loaded.

#### Scenario: None
- **WHEN** there are no categories
- **THEN** "No categories yet. Add your first one above." is shown

#### Scenario: Failed to load
- **WHEN** the categories cannot be loaded
- **THEN** "Couldn't load your categories. Check that the app is running, then try again." is shown with "Try again", and the todo list still works
