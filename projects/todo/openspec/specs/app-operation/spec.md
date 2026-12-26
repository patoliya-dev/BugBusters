# app-operation Specification

## Purpose

How a developer installs, starts and tests the app, and what the app guarantees about the data it keeps.

## Requirements

### Requirement: Data survives a restart
Categories and todos SHALL still be there, unchanged, after the app stops and starts again. The app SHALL create its storage on first start, with no separate server.

#### Scenario: Restart
- **WHEN** a category and a todo are created and the app is restarted with the same storage
- **THEN** both are returned exactly as before

#### Scenario: First start
- **WHEN** the app starts and its storage file and folder do not exist
- **THEN** creating a todo succeeds

### Requirement: One command each to start and test
From a fresh clone, one command SHALL install and start the app on port 8080, and one command SHALL install and run the tests. Both SHALL be in the README.

#### Scenario: Start
- **WHEN** a developer runs the README's start command in a fresh clone
- **THEN** the app answers on port 8080

#### Scenario: Test
- **WHEN** a developer runs the README's test command in a fresh clone
- **THEN** the automated tests run and pass without touching the app's real data
