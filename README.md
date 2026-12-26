# AIthon2026-2

## Ticket workflow agents

Subagents in `.claude/agents/`, used by `/build-ticket`:

| Agent     | Model                   | Role                                                           |
| --------- | ----------------------- | -------------------------------------------------------------- |
| analyst   | inherit (session model) | Reads the Jira ticket, raises gaps, drafts the OpenSpec change |
| developer | sonnet                  | Implements the approved change's tasks                         |
| tester    | sonnet                  | Writes and runs tests for every acceptance criterion           |
| reviewer  | sonnet                  | Read-only review for spec match, security and quality          |

The agent files were drafted in a Claude chat and added from `claude-agents.zip`.
