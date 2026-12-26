# BugBusters AI Dev Workspace (AI-thon 2026)

A spec-driven AI development workspace where one command (`/build-ticket <KEY|URL>`) turns a Jira ticket into tested, reviewed, and committed code using **Claude Code**, **OpenSpec**, and **Atlassian MCP**.

Shared agent configuration lives at the repo root (`.agents/`, `.claude/`, `AGENTS.md`, `CLAUDE.md`, `.mcp.json`, `scripts/`, `tests/`), so the same setup works across multiple projects.

- **Event:** Patoliya Infotech AI-thon 2026 (Dec 26, 2026)
- **Team:** **Bug Busters** — Keyur M (Lead), Isha J, Nikheel K, Alok M
- **Claude Operator:** `[TBD — team member signed in to Claude Code]`
- **Repository:** `https://github.com/patoliya-dev/BugBusters` (final code on `main`, tagged `final`)
- **Documentation:** See [`DOCS/`](./DOCS/) for the One-Page Summary, Full 12-Page Documentation, 10-Slide Presentation Deck, and Key Prompts Log.

---

## Applications (`projects/`)

Each application lives in `projects/<name>/` with its own `package.json`, dependencies, and framework config:

- `projects/todo/` — Next.js 16 + Prisma ORM 8 todo app. See [`projects/todo/README.md`](projects/todo/README.md).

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

When prompted, enable the project MCP servers (`shadcn`, `playwright`, `atlassian`, `next-devtools`, `context7`) and complete the Atlassian OAuth sign-in in your browser.

> **Secrets Policy:** No API tokens, passwords, or `.env` files are committed. Jira connects via Atlassian's hosted OAuth HTTP MCP server.

---

## Commands

### Root Workspace (Shared Agent CLI)
```bash
npm run ticket -- KAN-2                   # Read a Jira ticket in one shot
npm run ticket-wf -- branch KAN-2         # Ticket workflow helper (branch/status/pr/comment)
npm run mcp -- --list                     # Inspect Atlassian MCP tools
npm test                                  # Run agent CLI unit tests (Vitest)
npm run test:watch                        # Watch mode (Vitest)
```

### App (`projects/todo/`)
Run application commands from inside the project directory:
```bash
cd projects/todo
npm run dev                               # Development server
npm run build && npx next start -p 8080   # Production build & start on port 8080
npm run test:smoke                        # Smoke test
```

---

## How to Run `/build-ticket <KEY|URL>`

1. **Read & Clarify:** Reads the Jira ticket and comments. If requirements are unclear, it asks numbered questions on the ticket instead of guessing.
2. **Plan & Approve:** Drafts an OpenSpec change / plan and **waits for engineer approval** before writing any code.
3. **Build, Test & Review:** Creates a ticket branch (`BUG/<KEY>` for bugs, `feat/<KEY>` otherwise), implements approved tasks, runs Vitest + verification checks, and pauses for human/reviewer audit.
4. **Commit & Report:** Commits only after all tests and review checks pass, pushes/opens PR, updates Jira status, and posts a summary comment back to Jira.

---

## Workspace Structure

```text
BugBusters/
├── CLAUDE.md                        # Workspace layout, low-token rules & MCP map
├── AGENTS.md                        # Next.js 16 agent rules
├── .mcp.json                        # shadcn, playwright, atlassian, next-devtools, context7
├── .claude/
│   ├── agents/                      # analyst, developer, tester, reviewer
│   ├── commands/build-ticket.md     # /build-ticket command
│   └── skills/                      # Active Claude Code skills
├── .agents/skills/                  # Full shared skill definitions & references
├── openspec/                        # specs/ and changes/
├── scripts/                         # ticket.mjs, ticket-workflow.mjs, mcp.mjs
├── tests/                           # Agent CLI Vitest tests
├── projects/
│   └── todo/                        # Next.js 16 + Prisma ORM 8 todo app
└── DOCS/                            # Summary, Full Docs, PPT deck & prompts log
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
- `build-ticket` — Gated end-to-end Jira ticket delivery workflow
- `vitest-testing` — Writing and fixing Vitest tests
- `mcp-shortcuts` — Compact Atlassian / Jira / Confluence MCP usage
- `token-frugal` — Low-token reads, capped command output, compact summaries
- `verify-app` — Lean verification ladder (`typecheck`/`lint`/`npm test` → `build` → `test:smoke` → browser)

### Public Skills (from `skills-lock.json`)
| Skill | Source Repository |
| --- | --- |
| `playwright-cli` | `microsoft/playwright-cli` |
| `webapp-testing` | `anthropics/skills` |
| `improve-animations` | `emilkowalski/skills` |
| `shadcn` | `shadcn-ui/ui` |
| `migrate-radix-to-base` | `shadcn-ui/ui` |

---

## MCP Servers (`.mcp.json`)

| Server | Transport | Details |
| --- | --- | --- |
| `atlassian` | HTTP (OAuth) | `https://mcp.atlassian.com/v2/mcp` — Jira/JSM/Confluence |
| `playwright` | Local / stdio | Headless browser verification with compact text snapshots |
| `shadcn` | Local / stdio | Component registry access |
| `next-devtools` | Local / stdio | Running `npm run dev` errors and routes |
| `context7` | HTTP | Up-to-date library docs for non-Next.js libraries |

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
