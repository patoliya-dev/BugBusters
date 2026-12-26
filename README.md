# BugBusters AI Dev Workspace (AI-thon 2026)

A spec-driven AI development workspace where one command (`/build-ticket <KEY>`) turns a Jira ticket into tested, reviewed, and committed code using **Claude Code**, **OpenSpec**, and **Atlassian MCP**.

- **Event:** Patoliya Infotech AI-thon 2026 (Dec 26, 2026)
- **Team:** **Bug Busters** — Keyur M (Lead), Isha J, Nikheel K, Alok M
- **Claude Operator:** `[TBD — team member signed in to Claude Code]`
- **Repository:** `https://github.com/patoliya-dev/BugBusters` (final code on `main`, tagged `final`)
- **Documentation:** See [`DOCS/`](./DOCS/) for the One-Page Summary, Full 12-Page Documentation, and 10-Slide Presentation Deck.

---

## Prerequisites

- **Node.js:** `>= 22.20.0` (verified on `v22.21.1`)
- **OpenSpec CLI:** `npm install -g @fission-ai/openspec@latest` (verified on `2.4.2`)
- **Claude Code CLI:** Official `@anthropic-ai/claude-code` signed in by the named Claude operator
- **Editor:** VS Code
- **Jira Access:** Atlassian account with access to your Jira project (authenticates via hosted OAuth MCP — no tokens stored in this repo)

---

## Quick Setup (From a Fresh Clone)

```bash
git clone https://github.com/patoliya-dev/BugBusters.git
cd BugBusters
npm install
```

Start **Claude Code** from the repository root so it loads `CLAUDE.md`, `.mcp.json`, agents, and skills:

```bash
claude
```

When prompted, enable the three project MCP servers: `shadcn`, `playwright`, and `atlassian` (complete the Atlassian OAuth sign-in in your browser).

> **Secrets Policy:** No API tokens, passwords, or `.env` files are committed. Jira connects via Atlassian's hosted OAuth HTTP MCP server.

---

## Start & Test Commands

```bash
# Development server
npm run dev

# Production build & start on port 8080 (single start command)
npm run build && npx next start -p 8080

# Checks & smoke test
npm run typecheck
npm run lint
npm run test:smoke
```

> **Storage:** `[TBD — SQLite or JSON file]` (embedded storage, no separate DB server required).

---

## How to Run `/build-ticket <KEY>`

1. **Read & Clarify:** Runs `analyst` to read the Jira ticket and comments. If requirements are unclear, it posts numbered questions on the ticket instead of guessing.
2. **Propose & Approve:** Drafts an OpenSpec change under `openspec/changes/` and **waits for engineer approval** before writing any code.
3. **Build, Test & Review:** Creates a branch named after the ticket key; `developer` implements approved tasks, `tester` runs automated HTTP tests for every acceptance criterion, and `reviewer` performs a read-only security and spec audit.
4. **Commit & Report:** Commits only after all tests and review checks pass (message starts with the ticket key), archives the OpenSpec change, and comments the commit ID back to Jira.

---

## Workspace Structure

```text
BugBusters/
├── CLAUDE.md                        # Low-token rules, testing ladder & MCP map
├── AGENTS.md                        # Next.js 16 agent rules
├── .mcp.json                        # shadcn, playwright & atlassian (HTTP OAuth)
├── .claude/
│   ├── agents/                      # analyst, developer, tester, reviewer
│   └── skills/                      # Active Claude Code skills
├── .agents/skills/                  # Full skill definitions & references
├── openspec/
│   ├── specs/                       # Current verified behavior
│   └── changes/                     # One folder per ticket + archive/
├── app/  components/  lib/          # Next.js 16.5.3 + React 19.3.1 app
├── scripts/smoke-test.mjs           # Automated startup & endpoint smoke test
└── DOCS/                            # Summary, Full Docs & PPT deck
```

---

## Ticket Workflow Agents & Claude Models

Subagents in `.claude/agents/`, used by `/build-ticket`:

| Agent | Model | Role |
| --- | --- | --- |
| `analyst` | `inherit` (session model) | Reads the Jira ticket, raises gaps, drafts the OpenSpec change |
| `developer` | `sonnet` | Implements the approved change's tasks on the ticket branch |
| `tester` | `sonnet` | Writes and runs HTTP tests for every acceptance criterion |
| `reviewer` | `sonnet` | Read-only review for spec match, security, and code quality |

- **Session Model:** `[TBD — e.g., Claude Sonnet / Opus]`

---

## Skills Used (With Credits)

### Custom Team Skills
- `token-frugal` — Low-token reads, capped command output, compact summaries
- `verify-app` — Lean verification ladder (`typecheck`/`lint` → `build` → `test:smoke` → browser)

### Public Skills (from `skills-lock.json`)
| Skill | Source Repository |
| --- | --- |
| `playwright-cli` | `microsoft/playwright-cli` |
| `webapp-testing` | `anthropics/skills` |
| `improve-animations` | `emilkowalski/skills` |
| `shadcn` | `shadcn-ui/ui` |
| `migrate-radix-to-base` | `shadcn-ui/ui` |

### Workflow Skills
- `build-ticket` `[TBD — planned]` — End-to-end Jira ticket orchestrator
- `coding-standards` `[TBD — planned]` — Stack conventions, port `8080`, storage & error contract
- `openspec-*` `[TBD — planned]` — OpenSpec propose, apply, and archive skills (`@fission-ai/openspec`)

---

## MCP Servers (`.mcp.json`)

| Server | Transport | Details |
| --- | --- | --- |
| `atlassian` | HTTP (OAuth) | `https://mcp.atlassian.com/v1/mcp` — read/comment on Jira tickets |
| `playwright` | Local / stdio | Headless browser verification with compact text snapshots |
| `shadcn` | Local / stdio | Component registry access |

---

## Practice Ticket Results

| Ticket | Scope | Tests Passed / Total | Status |
| --- | --- | --- | --- |
| Ticket 1 | Base Todo API (categories, todos, subtasks, rules, errors) | `[X / Y]` | `[TBD]` |
| Ticket 2 | Search, filters, sorting & pagination on `GET /todos` | `[X / Y]` | `[TBD]` |

---

## Manual Edits Declaration

- The four agent files in `.claude/agents/` were drafted in a Claude chat and added from `claude-agents.zip`.
- `[TBD — State "None (secrets and sign-ins only)" or list any additional manual edits before 4:00 PM code freeze.]`

---

## Submission Checklist (Before 4:00 PM)

- [ ] Merge ticket and agent branches into `main`
- [ ] Commit all agents, skills, `openspec/` outputs, and updated `DOCS/`
- [ ] Confirm zero secrets/tokens are committed
- [ ] Fill in all `[TBD]` placeholders above
- [ ] Tag the final commit on `main` as `final` and push (`git push origin main --tags`)
