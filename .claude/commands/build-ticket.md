---
description: Build a Jira ticket end-to-end (plan, approval, code, verify, review, branch, commit, push, PR, Jira update).
argument-hint: <ticket-key-or-url>
---

Invoke the `build-ticket` skill with this argument: $ARGUMENTS

Follow its gated workflow exactly: fetch ticket via `npm run ticket -- $ARGUMENTS`, plan and ask for approval, implement, verify, ask for human code review, then branch/commit/push/PR and update Jira status with the PR link.
