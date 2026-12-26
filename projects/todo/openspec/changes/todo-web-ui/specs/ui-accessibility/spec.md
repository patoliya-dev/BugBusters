# Spec Delta

## Purpose
What the browser UI guarantees to people using a keyboard, a screen reader, a small screen, a dark theme or reduced motion.

## ADDED Requirements

### Requirement: Keyboard and labels
Every action SHALL work by keyboard with visible focus, and every control SHALL have an accessible name. Errors and results SHALL be announced to screen readers.

#### Scenario: Keyboard only
- **WHEN** a user adds, opens, edits, completes and deletes a todo, and manages subtasks and categories, with only the keyboard
- **THEN** every step succeeds and the focused control is always visibly marked

#### Scenario: Focus after closing or deleting
- **WHEN** a dialog or the phone detail closes, or a focused item is deleted
- **THEN** focus returns to the control that opened it or, if that is gone, to a nearby control

### Requirement: Readable in light and dark
The theme SHALL follow the system setting. Text contrast SHALL be at least 4.5:1 in both themes, and no meaning SHALL depend on colour alone.

#### Scenario: Both themes
- **WHEN** the system is set to light, then dark
- **THEN** the screen follows, and all text, including placeholders and errors, has at least 4.5:1 contrast

### Requirement: Small screens
There SHALL be no horizontal scroll at 375px wide.

#### Scenario: Long content at 375px
- **WHEN** the list, detail and Categories dialog show a 100-character title and category name without spaces at 375px
- **THEN** the text wraps and nothing scrolls sideways

### Requirement: Reduced motion
With reduced motion set, changes SHALL be instant.

#### Scenario: Reduced motion
- **WHEN** a user with reduced motion ticks a subtask or opens a dialog
- **THEN** nothing animates
