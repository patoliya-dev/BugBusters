# BugBusters workspace

BugBusters is a workspace where Claude Code agents build apps with you. You give it a Jira ticket or an idea; it writes a spec, waits for your approval, then writes, tests and reviews the code.

- **Just want to run the todo app?** See [Run the todo app](#run-the-todo-app). It needs only Bun and Node.js.
- **Want to build with the agents?** Read [How it works](#how-it-works), then [Set up the agents](#set-up-the-agents).

## Run the todo app

Install [Bun](https://bun.sh) and Node.js 22.20 or later, clone this repository, then from its root:

```bash
cd projects/todo
bun run up
```

This installs, builds and starts the app on http://localhost:8080. Press `Ctrl+C` to stop it. Check it from a second terminal:

```bash
curl http://localhost:8080/categories
# {"data":[]} on a new database

curl -X POST http://localhost:8080/categories \
  -H "Content-Type: application/json" -d '{"name":"Work"}'
```

The app is a REST API for now: the web page shows only a heading until the UI milestones are built. If port 8080 is taken, run `PORT=3000 bun run up`. The [todo README](projects/todo/README.md) has all endpoints, settings and scripts.

## How it works

```mermaid
flowchart TD
    A["Jira ticket: /build-ticket KEY"] --> B["analyst writes the spec"]
    B --> C{"You approve the spec?"}
    C -- "Request changes" --> B
    C -- "Yes" --> D["developer writes the code on a new branch"]
    D --> E["tester tests every acceptance criterion"]
    E --> F["reviewer checks the changes"]
    E -- "Fails" --> D
    F -- "Problems found" --> D
    F -- "Passes" --> G{"You approve the code?"}
    G -- "Request changes" --> D
    G -- "Yes" --> H["Commit, pull request, Jira moves to In Review"]
```

Nothing is coded before you approve the spec, and nothing is committed before you approve the code.

Type these commands in Claude Code:

| Command | Does |
|---|---|
| `/build-ticket PROJ-123` | Takes a Jira ticket from spec to pull request |
| `/new-project [name]` | Starts a new app: a few questions, product docs (PRDs) for you to approve, then the build, one milestone at a time |
| `/todo` | Shows what is next for the todo app and offers to start it |
| `/todo PROJ-123` | Delivers a ticket in the todo app |
| `/todo <request>` | Answers a question or makes a change without a ticket |
| `/code-review <github-url>` | Reviews a pull request, commit, compare, branch or whole repository; posts findings on the PR only if you agree |
| `/code-review` | Reviews your local changes |

Every app gets its own command like `/todo`. `/new-project` creates it.

`/code-review` here replaces the one built into Claude Code while you work in this repo.

## Set up the agents

1. Install [Claude Code](https://claude.com/claude-code), Bun, Node.js 22.20 or later, the [GitHub CLI](https://cli.github.com) and OpenSpec:

   ```bash
   bun add -g @fission-ai/openspec@latest
   ```

2. Sign in to GitHub with `gh auth login`. Pull requests are opened with it.
3. Run `bun install` at the repo root.
4. Run `claude` from the repo root, type `/mcp` and connect the `atlassian` server. This is your Jira login.
5. Check Jira access from a terminal, using a real ticket key: `bun run ticket PROJ-123`.
6. In Claude Code, run `/build-ticket PROJ-123` or `/todo`.

**Optional: code memory.** Put [codebase-memory-mcp](https://github.com/DeusData/codebase-memory-mcp) on your `PATH` and run `codebase-memory-mcp config set auto_index true`. It lets agents find code faster; everything else works without it.

### If something goes wrong

| Problem | Fix |
|---|---|
| "Several Jira sites found" | Create `.env` at the repo root with `ATLASSIAN_SITE_URL=https://<your-site>.atlassian.net`. Git ignores this file. |
| "Atlassian MCP token expired" or "not authenticated" | Reconnect `atlassian` with `/mcp` in Claude Code |
| A new `/<app>` command is not in the menu | Restart Claude Code |

## What is where

| Path | Contains |
|---|---|
| `projects/<app>/` | One app, with its own README, dependencies and tests |
| `projects/<app>/prd/` | What the app should do, and its milestones |
| `projects/<app>/openspec/` | `specs/` is current behaviour; `changes/` has one folder per change in progress |
| `projects/<app>/CATALOG.md` | Generated list of files and exports, so agents don't rescan the app. Only its Notes section is edited by hand. |
| `.claude/agents/` | The `analyst`, `developer`, `tester` and `reviewer` agents |
| `.agents/skills/` | Instructions the agents follow, linked from `.claude/skills/` |
| `.mcp.json` | Connections to outside tools such as Jira |
| `scripts/`, `tests/` | The shared command-line tools and their tests |

## Commands at the repo root

| Command | Does |
|---|---|
| `bun run ticket <KEY>` | Shows a Jira ticket |
| `bun run project catalog <app>` | Refreshes the app's `CATALOG.md` and code memory |
| `bun run project find <app> <words>` | Finds code by name or meaning (needs code memory) |
| `bun run project callers <app> <function>` | Shows what calls a function (needs code memory) |
| `bun run test` | Tests the shared tools, not the apps |

To test an app, run `bun install && bun run test` in its folder. Use `bun run test`, not `bun test`, which starts a different test runner.
