# Overview

Source: [KAN-1](https://patoliya-bug-busters.atlassian.net/browse/KAN-1), "Base todo app".

## Problem
As a user, I want to manage todos with categories, priorities, due dates and subtasks so that I can organise my work.

## Users
- A person organising their own work in the web UI.
- API clients calling the REST endpoints.
- There is no login, so everyone who can reach the app shares the same data.

## Goals
- Every endpoint, rule and error message in KAN-1 works exactly as written (AC1 to AC5).
- Data survives a restart (AC6).
- One command installs and starts the app on port 8080, and one runs the tests (AC7).
- A web UI covers the same actions as the API. (Added by the user; not in KAN-1.)

## Out of scope
Login, saved filters, filtering by several values at once, and deployment. Search, filters, sorting and pagination of the list API were added by KAN-2.

`Assumption:` reminders and drag and drop are also left out, because nobody asked for them.
