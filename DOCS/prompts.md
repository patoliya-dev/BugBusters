# Key Prompts Log — BugBusters AI Dev Workspace

Deliverable #3 for **Patoliya Infotech AI-thon 2026** (Dec 26, 2026).

- **Team:** Bug Busters — Keyur M (Lead), Isha J, Nikheel K, Alok M
- **Claude Operator:** `[TBD — team member signed in to Claude Code]`
- **Models Used:** Session model `[TBD]` · Agents: `inherit` (`analyst`), `sonnet` (`developer`, `tester`, `reviewer`)
- **Repository:** `https://github.com/patoliya-dev/BugBusters`

> **Secrets Note:** No API tokens, passwords, emails, or client data are included in this log.

---

## 1. Phase 1 — Initial Workspace Setup

- **Branch / Commit:** `feat/project-setup` (`da2aeda`)
- **What it created:** Initial project setup, MCP config, and verification workflow (later refactored to shared root CLI + per-app `projects/<app>/`).
- **Prompt Used:**
  ```text
  [Paste exact prompt from Claude operator session for feat/project-setup]
  ```

---

## 2. Phase 2 — Jira / Atlassian MCP Connection

- **Branch / Commit:** `feat/jira-mcp` (`68c7888`)
- **What it created:** Added hosted HTTP OAuth MCP server `atlassian` (now `https://mcp.atlassian.com/v2/mcp`) to `.mcp.json` with zero hard-coded credentials.
- **Prompt Used:**
  ```text
  [Paste exact prompt from Claude operator session for adding Jira / Atlassian MCP]
  ```
- **Connection Verification Command:**
  ```bash
  npm run ticket -- <KEY>
  ```

---

## 3. Phase 3 — Per-Project OpenSpec & Skills

- **Branch / PR / Commit:** `feat/openspec-per-project` (PR #6, `69506fa`)
- **What it created:** Per-app OpenSpec setup (`projects/<app>/openspec/`) and the 7 OpenSpec skills (`openspec`, `openspec-explore`, `openspec-propose`, `openspec-update-change`, `openspec-apply-change`, `openspec-sync-specs`, `openspec-archive-change`).
- **Prompt Used:**
  ```text
  [Paste exact prompt from Claude operator session for PR #6]
  ```

---

## 4. Phase 4 — Role Subagents, `/build-ticket` & `/new-project`

- **Branch / PR / Commit:** `feat/project-setup` (PR #7, `c7624a5`)
- **What it created:** Merged `.claude/agents/{analyst,developer,tester,reviewer}.md` onto `main`, wired them into `build-ticket`, added the `/new-project [name]` workflow, and consolidated `CLAUDE.md`, `scripts/`, and Vitest `tests/`.
- **Prompt Used:**
  ```text
  [Paste exact prompt from Claude operator session for PR #7]
  ```

---

## 5. Phase 5 — Practice Ticket Runs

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

## 6. Prompting Principles & Token-Efficiency Rules

- **Narrow reads first:** Prefer `rg -n` and `sed -n 'A,Bp'` over reading full files; skip lockfiles and generated output.
- **Human approval gate:** No branch and no app code until an engineer approves the generated OpenSpec change.
- **Test from the spec, not the code:** The `tester` agent derives HTTP tests directly from acceptance criteria in `projects/<app>/openspec/changes/`.
- **Compact return contracts:** Every subagent returns a capped summary (`analyst` < 200 words, `developer` < 150 words, `tester` PASS/FAIL + failures only, `reviewer` one-line BLOCKER/NOTE findings).
- **Read-only final gate:** The `reviewer` agent never edits files and blocks commits if any AC lacks a passing test or has a security issue.
