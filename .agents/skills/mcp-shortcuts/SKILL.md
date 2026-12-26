---
name: mcp-shortcuts
description: Use Jira, Confluence and the connected MCP servers with minimal tokens. Load for ticket lookups or before calling an MCP tool. To deliver a ticket, use build-ticket instead.
---

# MCP shortcuts (low token)

## Golden rule
Given a Jira key, number, or URL, **run a script — do not call MCP discovery tools or browse in chat**:

```bash
npm run ticket -- <KEY>          # key, URL, or bare number ("2")
npm run ticket -- <KEY> --full   # full description + all comments
npm run ticket -- <KEY> --json   # machine-readable JSON
npm run ticket -- --search "pagination"
npm run ticket -- --jql "project = <PROJECT> AND status = 'To Do'"
```

`scripts/ticket.mjs` calls `getJiraIssue` (`view: "evidence"`) + `listJiraIssueComments` (`orderBy: "-created"`, default 5) in one shot and prints key, summary, status, type, priority, assignee, reporter, labels, updated, URL, trimmed description, and recent comments. Use `--max-desc N` / `--comments N` to tune size. Auth uses Claude Code's Atlassian login, and the site is looked up from it. If the login has several sites, set `ATLASSIAN_SITE_URL` (see `.env.example`). **Never print or paste credentials into context.** If the token expired, ask the user to reconnect the `atlassian` MCP in Claude Code (`/mcp`).

Ticket workflow CLI (branch/status/PR comment — used by `/build-ticket`):
```bash
npm run ticket-wf -- branch  <KEY> [--dry] [--base origin/main]  # BUG/<KEY> for Bug, feat/<KEY> otherwise
npm run ticket-wf -- status  <KEY> "In Progress"                 # To Do | In Progress | In Review | Done
npm run ticket-wf -- pr      <KEY> <PR_URL> [--notes "..."]      # -> In Review + professional PR comment
npm run ticket-wf -- comment <KEY> --body "..."                  # or --file notes.md / stdin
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
| `next-devtools` (`.mcp.json`) | Errors, routes, build state | Only when `npm run dev` is running; try `verify-app` first. |
| `context7` (`.mcp.json`) | Docs for non-Next.js libs | Resolve library ID → scoped docs. For Next.js 16 see `coding-standards`. |
| GitHub | PRs / Actions | No MCP server. Use the `gh` CLI. |

## Rules
- Never call `tools/list` or `atlassianUserInfo` just to "explore"; use `npm run mcp -- --list`.
- Keep `maxResults` small and `view: "compact"`; escalate to `--full` / `view: "full"` only when details are missing.
