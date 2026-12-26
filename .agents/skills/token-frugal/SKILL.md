---
name: token-frugal
description: Reduce Claude token usage in this repo while keeping answers correct. Use when a task is large, repetitive, test-heavy, or the user asks to save/reduce tokens or be concise.
---

# Token-frugal workflow

1. **Read narrowly.** Use `rg -n` to locate, `sed -n 'A,Bp'` to read a slice. Avoid full-file `cat`, `find` over `node_modules`, and reading `package-lock.json`, `.next/`, or generated files.
2. **Batch independent work.** Combine checks into one shell call with `&&`; parallelize independent tool calls.
3. **Cap output at the source.** `| tail -n 40`, `git diff --stat` before `git diff`, `--reporter=dot`, `ls` with explicit paths. Never paste long logs or whole files into the reply.
4. **One skill at a time.** Load a skill only when it applies; skip reference docs until the main SKILL.md says you need them. Never invoke subagents for small tasks.
5. **Minimal MCP surface.** Load `mcp-shortcuts` before any MCP work. For Jira tickets/Confluence, run `npm run ticket -- <KEY>` or `npm run mcp -- <tool> '{...}'` instead of MCP discovery calls in chat. Keep `--caps` off on Playwright MCP; use `browser_find` or a scoped `browser_snapshot` instead of full snapshots, and accessibility text instead of screenshots (`--image-responses=omit`).
6. **Stop on pass.** No extra exploration, refactoring, or re-verification after checks pass.
7. **Reply short.** Outcome + changed files + any failure, in 1–3 lines. No summaries of unchanged code.
