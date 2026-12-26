# Key Prompts Log — BugBusters AI Dev Workspace

Deliverable #3 for **Patoliya Infotech AI-thon 2026** (Dec 26, 2026).

- **Team:** Bug Busters — Keyur M (Lead), Isha J, Nikheel K, Alok M
- **Claude Operator:** `[TBD — team member signed in to Claude Code]`
- **Models Used:** Session model `[TBD]` · Agents: `inherit` (`analyst`), `sonnet` (`developer`, `tester`, `reviewer`)
- **Repository:** `https://github.com/patoliya-dev/BugBusters`

> **Secrets Note:** No API tokens, passwords, emails, or client data are included in this log.

---

## 1. Phase 1 — Workspace & App Setup

- **Branch / Commit:** `feat/project-setup` (`da2aeda`)
- **What it created:** Next.js `16.5.3`, React `19.3.1`, TypeScript `5`, Tailwind CSS v4, `shadcn` / `@base-ui/react`, Playwright setup, `scripts/smoke-test.mjs`, `CLAUDE.md`, `token-frugal`, and `verify-app` skills.
- **OpenSpec Init Command:**
  ```bash
  openspec init
  ```
- **Prompt Used:**
  ```text
  [Paste exact prompt from Claude operator session for feat/project-setup]
  ```

---

## 2. Phase 2 — Jira / Atlassian MCP Connection

- **Branch / Commit:** `feat/jira-mcp` (`68c7888`)
- **What it created:** Added hosted HTTP OAuth MCP server `atlassian` (`https://mcp.atlassian.com/v1/mcp`) to `.mcp.json` with zero hard-coded credentials.
- **Prompt Used:**
  ```text
  [Paste exact prompt from Claude operator session for adding Jira / Atlassian MCP]
  ```
- **Connection Verification Prompt:**
  ```text
  List my Jira projects
  ```

---

## 3. Phase 3 — Agents & Workflow Skills

- **Branch / Commit:** `chore/add-ticket-agents` (`df3722c`)
- **What it created:** `.claude/agents/analyst.md`, `developer.md`, `tester.md`, `reviewer.md`, `.claude/settings.json`, and initial agent documentation in `README.md` (drafted in a Claude chat and added from `claude-agents.zip`).
- **Prompt Used (Agents):**
  ```text
  [Paste exact prompt used in Claude chat to generate the 4 agent files]
  ```
- **Prompt Used (`build-ticket` & `coding-standards` Skills):**
  ```text
  [Paste exact prompt from Claude operator session once added]
  ```

---

## 4. Phase 4 — Practice Ticket Runs

### Ticket 1 — Base Todo API
- **Jira Ticket Key:** `[TBD — e.g., PROJ-1]`
- **Command:**
  ```text
  /build-ticket <TICKET-1-KEY>
  ```
- **Human Approval / Clarification Prompt:**
  ```text
  [Paste engineer approval reply or answers to any analyst questions]
  ```
- **Commit / Branch:** `[TBD — branch name & commit hash]`

### Ticket 2 — Search, Filters, Sorting & Pagination
- **Jira Ticket Key:** `[TBD — e.g., PROJ-2]`
- **Command:**
  ```text
  /build-ticket <TICKET-2-KEY>
  ```
- **Human Approval / Clarification Prompt:**
  ```text
  [Paste engineer approval reply or answers to any analyst questions]
  ```
- **Commit / Branch:** `[TBD — branch name & commit hash]`

---

## 5. Prompting Principles & Token-Efficiency Rules

- **Narrow reads first:** Prefer targeted search (`rg -n`, `sed -n`) over reading full files.
- **Human approval gate:** No code is written until an engineer approves the generated OpenSpec change.
- **Test from the spec, not the code:** The `tester` agent derives HTTP tests directly from acceptance criteria in `openspec/changes/`.
- **Compact return contracts:** Every subagent returns a capped summary (`analyst` < 200 words, `developer` < 150 words, `tester` PASS/FAIL + failures only, `reviewer` one-line BLOCKER/NOTE findings).
- **Read-only final gate:** The `reviewer` agent never edits files and blocks commits if any AC lacks a passing test or has a security issue.
