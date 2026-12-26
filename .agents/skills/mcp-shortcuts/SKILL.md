---
name: mcp-shortcuts
description: Use the connected MCP servers (Atlassian, Playwright, shadcn, next-devtools, context7, GitHub) with minimal tokens. Load when given a Jira ticket key/number, asked to look up tickets or Confluence pages, or before calling an MCP tool.
---

# MCP shortcuts (low token)

## Golden rule
Given a Jira key, number, or URL, **run a script — do not call MCP discovery tools or browse in chat**:

```bash
npm run ticket -- KAN-2          # key, URL, or bare number ("2")
npm run ticket -- KAN-2 --full   # full description + all comments
npm run ticket -- KAN-2 --json   # machine-readable JSON
npm run ticket -- --search "pagination"
npm run ticket -- --jql "project = KAN AND status = 'To Do'"
```

`scripts/ticket.mjs` calls `getJiraIssue` (`view: "evidence"`) + `listJiraIssueComments` (`orderBy: "-created"`, default 5) in one shot and prints key, summary, status, type, priority, assignee, reporter, labels, updated, URL, trimmed description, and recent comments. Use `--max-desc N` / `--comments N` to tune size. Auth and `cloudId` come from `scripts/mcp-client.mjs` (cached Claude Code OAuth token in `~/.claude/.credentials.json`, optional `ATLASSIAN_MCP_TOKEN`, `ATLASSIAN_CLOUD_ID`, `ATLASSIAN_SITE_URL`). **Never print or paste credentials into context.** If the token expired, ask the user to reconnect the `atlassian` MCP in Claude Code (`/mcp`).

Ticket workflow CLI (branch/status/PR comment — used by `/build-ticket`):
```bash
npm run ticket-wf -- branch  KAN-2 [--dry] [--base origin/main]  # BUG/<KEY> for Bug, feat/<KEY> otherwise
npm run ticket-wf -- status  KAN-2 "In Progress"                 # To Do | In Progress | In Review | Done
npm run ticket-wf -- pr      KAN-2 <PR_URL> [--notes "..."]      # -> In Review + professional PR comment
npm run ticket-wf -- comment KAN-2 --body "..."                  # or --file notes.md / stdin
```

Generic Atlassian MCP CLI (same auth):
```bash
npm run mcp -- --list                                   # tool names only
npm run mcp -- --schema getJiraIssue                    # args for one tool
npm run mcp -- searchConfluence '{"cql":"text ~ \"todo\"","limit":5}'
npm run mcp -- getConfluenceContent '{"contentUrl":"https://...","detail":"summary"}'
```
`cloudId` is auto-injected when a tool requires it. `--full` disables the 6000-char output cap.

## Direct MCP tool usage (when a script doesn't fit)
| Server | Use for | Token-cheap call |
|---|---|---|
| `atlassian` (`.mcp.json`, OAuth) | Jira / JSM / Confluence | One issue: `getJiraIssue` with `view: "compact"` or `"evidence"`. Many: `searchJiraIssuesUsingJql` with bounded JQL (`updated >= -365d`), `maxResults` <= 20, `view: "compact"`. Comments: `listJiraIssueComments` with `maxResults` <= 10, `orderBy: "-created"`. Confluence: `searchConfluence` (CQL) then `getConfluenceContent` with `detail: "summary"`. Avoid `search` (Rovo Search costs credits); prefer JQL/CQL. Call `getAccessibleAtlassianResources` only if `cloudId` is unknown. |
| `playwright` (`.mcp.json`, headless) | Browser UI verification | `browser_navigate` → `browser_find` or scoped `browser_snapshot` (`depth`/`target`). `--image-responses=omit` is set; no screenshots unless asked. |
| `shadcn` (`.mcp.json`) | Registry components/docs | Look up component/registry item before hand-writing UI primitives. |
| `next-devtools` (`.mcp.json`) | Errors, routes, build state | Only when `npm run dev` is running; prefer `npm run typecheck && npm run lint` first (see `verify-app`). |
| `context7` (`.mcp.json`) | Docs for non-Next.js libs | Resolve library ID → scoped docs. For Next.js 16 read `node_modules/next/dist/docs/` per `AGENTS.md` instead. |
| `github` | PRs / Actions | **Not enabled in `.mcp.json`** (removed; `.claude/settings.local.json` still lists it). Use `gh` CLI, or re-add the server with `GITHUB_PAT`. |

## Rules
- Never call `tools/list`, `getAccessibleAtlassianResources`, or `atlassianUserInfo` just to "explore" — use `npm run mcp -- --list` or the known `cloudId` instead.
- Never ask the user to paste ticket text; fetch it with `npm run ticket -- <KEY>`.
- Keep `maxResults` small and `view: "compact"`; escalate to `--full` / `view: "full"` only when details are missing.
- Stop after the ticket or page is retrieved; do not re-verify.
