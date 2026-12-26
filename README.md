# BugBusters AI Dev Workspace (AI-thon 2026)

One command, `/build-ticket <KEY>`, turns a Jira ticket into an approved spec, tested code, and a pull request using **Claude Code**, **OpenSpec**, and **Atlassian MCP**.

`/new-project [name]` starts a new app: a few questions, PRDs in `projects/<app>/prd/`, your approval, then the build, one milestone at a time.

- **Event:** Patoliya Infotech AI-thon 2026 (Dec 26, 2026)
- **Team:** **Bug Busters** — Keyur M (Lead), Isha J, Nikheel K, Alok M
- **Claude Operator:** `[TBD — team member signed in to Claude Code]`
- **Repository:** `https://github.com/patoliya-dev/BugBusters` (final code on `main`, tagged `final`)
- **Documentation:** See [`DOCS/`](./DOCS/) for the One-Page Summary, Full 12-Page Documentation, 10-Slide Presentation Deck, and Key Prompts Log.

---

## Workspace Architecture

- **Apps:** Each app lives in `projects/<app>/` with its own `README.md`, `package.json`, dependencies, start and test commands.
  - `projects/todo/` — Next.js 16 + Prisma ORM 8 todo app. See [`projects/todo/README.md`](projects/todo/README.md).
- **Specs:** OpenSpec runs **per app** in `projects/<app>/openspec/` (`specs/` = current behaviour, `changes/` = one folder per ticket). Never create `openspec/` at the repo root.
- **Agents:** `analyst`, `developer`, `tester`, and `reviewer` in `.claude/agents/`.
- **Skills:** Shared at the repo root in `.agents/skills/`, linked from `.claude/skills/`.

---

## Setup

1. Install **Node.js 22.20+** (verified on `v22.21.1`), the **GitHub CLI (`gh`)**, and **OpenSpec**:
   ```bash
   npm install -g @fission-ai/openspec@latest
   ```
2. Install dependencies at the repo root:
   ```bash
   git clone https://github.com/patoliya-dev/BugBusters.git
   cd BugBusters
   npm install
   ```
3. Start **Claude Code** from the repo root and connect the `atlassian` server with `/mcp` (complete the Atlassian OAuth sign-in in your browser).
4. **Optional:** Only if your login has several Jira sites, copy `.env.example` to `.env` and set `ATLASSIAN_SITE_URL`.
5. Verify Jira access:
   ```bash
   npm run ticket -- <KEY>
   ```

> **Secrets Policy:** Never read, print, or commit `.env`, tokens, or credentials.

---

## Commands

### Root Workspace (Shared Jira & MCP Tools)
```bash
npm run ticket -- KAN-2                   # Read a Jira ticket in one shot
npm run ticket-wf -- branch KAN-2         # Ticket workflow helper (branch/status/pr/comment)
npm run mcp -- --list                     # Inspect Atlassian MCP tools
npm test                                  # Test the shared Jira and MCP tools (Vitest)
npm run test:watch                        # Watch mode (Vitest)
```

### App (`projects/todo/`)
Run app and `openspec` commands from inside the project directory:
```bash
cd projects/todo
npm run dev                               # Development server
npm run build && npx next start -p 8080   # Production build & start on port 8080
npm run test:smoke                        # Smoke test
```

---

## How to Run `/build-ticket <KEY>`

1. **Read & Clarify:** `analyst` reads the Jira ticket and comments. If requirements are unclear, it posts numbered questions on the ticket instead of guessing.
2. **Propose & Approve:** Drafts an OpenSpec change in `projects/<app>/openspec/changes/` and **waits for engineer approval** before creating a branch or writing any code.
3. **Build, Test & Review:** Creates a ticket branch (`BUG/<KEY>` for bugs, `feat/<KEY>` otherwise); `developer` implements approved tasks, `tester` runs HTTP tests for every acceptance criterion, and `reviewer` performs a read-only security and spec audit.
4. **Commit & Report:** Commits only after all tests and review checks pass, pushes/opens a PR, updates Jira status, and posts a summary comment back to Jira.

---

## Workspace Structure

```text
BugBusters/
├── CLAUDE.md                        # Shared workspace layout, rules & token budget
├── .mcp.json                        # shadcn, playwright, atlassian, next-devtools, context7
├── .claude/
│   ├── agents/                      # analyst, developer, tester, reviewer
│   └── skills/                      # Symlinks to .agents/skills/
├── .agents/skills/                  # Shared custom, public & OpenSpec skills
├── scripts/                         # ticket.mjs, ticket-workflow.mjs, mcp.mjs
├── tests/                           # Shared Jira & MCP CLI tests (Vitest)
├── projects/
│   └── todo/                        # Next.js 16 + Prisma ORM 8 app + openspec/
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
- `build-ticket` — Deliver a Jira ticket end-to-end
- `new-project` — Start a new app in `projects/` (questions, PRDs, approval, build by milestone)
- `coding-standards` — App coding, review, and contract conventions
- `vitest-testing` — Writing and fixing Vitest tests
- `verify-app` — Checking that an app works
- `mcp-shortcuts` — Jira, Confluence, or MCP work outside `/build-ticket`

### OpenSpec Skills (`@fission-ai/openspec`)
- `openspec`, `openspec-explore`, `openspec-propose`, `openspec-update-change`, `openspec-apply-change`, `openspec-sync-specs`, `openspec-archive-change`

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
- [ ] Commit all agents, skills, per-app `openspec/` outputs, and updated `DOCS/`
- [ ] Confirm zero secrets/tokens are committed
- [ ] Fill in all `[TBD]` placeholders above
- [ ] Tag the final commit on `main` as `final` and push (`git push origin main --tags`)
