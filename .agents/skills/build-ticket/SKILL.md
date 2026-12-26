---
name: build-ticket
description: Build a Jira ticket end-to-end with minimal tokens. Usage: /build-ticket <ticket-key-or-url> (argument: $ARGUMENTS). Fetches ticket via CLI, plans with approval, implements, verifies, requests human code review, creates BUG/<key> or feat/<key> branch, commits, pushes, opens a PR, moves the Jira status and posts the PR link in a professional comment.
argument-hint: <ticket-key-or-url>
---

# /build-ticket — end-to-end ticket delivery

Input: `$ARGUMENTS` — a Jira key (`KAN-2`), a bare number (`2`), or a Jira browse URL. If absent or ambiguous, ask for the exact ticket once.

Hard gates: **never skip the plan-approval gate or the human code-review gate** unless the user explicitly says to skip them. Be concise, factual, and professional in all commits, PR text, and Jira comments.

## 1. Fetch the ticket (one command, near-zero tokens)
```bash
npm run ticket -- <ticket-key-or-url>
```
Do not call `tools/list`, `getAccessibleAtlassianResources`, `atlassianUserInfo`, Rovo `search`, or read `~/.claude/.credentials.json`. Use `npm run ticket -- --full` only if the description or comments are truncated. For extra context (linked issues, Confluence), load `mcp-shortcuts` and use `npm run mcp -- <tool> '{...}'`.

Determine branch name without guessing issue type:
```bash
npm run ticket-wf -- branch <KEY> --dry   # BUG/<KEY> for Bug, feat/<KEY> otherwise
```

## 2. Plan → ask for approval and suggestions
Read only the files the ticket touches (`rg -n` to locate, `sed -n 'A,Bp'` to read). Present a compact plan:
- Ticket key, summary, type, acceptance criteria (condensed)
- Files to add/modify and the approach
- Test cases to add in Vitest (unit tests for acceptance criteria, happy path + edge/error cases)
- Verification steps (typecheck/lint/`npm test`/build/smoke/browser as applicable)
- Branch name, expected Jira status flow (`To Do → In Progress → In Review`, and `Done` only after merge)
- Risks or open questions

Then **stop and ask the user to approve or suggest changes**. Do not create branches, edit files, or transition the ticket before approval.

## 3. Start the branch and ticket status
After approval:
```bash
npm run ticket-wf -- branch <KEY>      # checks out BUG/<KEY> or feat/<KEY> from origin/main
npm run ticket-wf -- status <KEY> "In Progress"
```
If the working tree is dirty with unrelated work, ask the user to commit or stash it first. Never stash or discard user changes silently.

## 4. Implement
Make only the changes required by the ticket. Follow `AGENTS.md` (Next.js 16 docs in `node_modules/next/dist/docs/`), existing repo conventions, and `mcp-shortcuts` for registry/docs lookups. Never commit `.env`, credentials, lockfile churn from unrelated work, or generated `.next/` artifacts.

## 5. Write Vitest tests and verify before review
Load `vitest-testing` to add test cases covering the ticket's acceptance criteria, then `verify-app` and climb only as far as needed:
```bash
npx vitest run tests/<file>.test.mjs      # while iterating
npm run typecheck && npm run lint && npm test 2>&1 | tail -n 40
npm run build 2>&1 | tail -n 40          # when routing/layout/deps changed
npm run test:smoke                        # when runtime matters
```
Use `playwright` MCP (`browser_find` / scoped `browser_snapshot`) only when UI behavior changed. Fix failures and re-run the failing check. Record a one-line verification summary (commands + pass/fail, test count). Do not proceed with a failing check.

## 6. Human code review gate
Show `git diff --stat`, the key changes, and the verification summary. **Stop and ask the human to review the code** and confirm it is ready to commit/push. If they request changes, implement, re-verify, and ask again.

## 7. Commit, push, pull request
Only after explicit human approval:
```bash
git status --short
git add <explicit ticket files>
git commit -m "<feat|fix>(<scope>): <summary> (<KEY>)"
git push -u origin <branch>
gh pr create --base main --head <branch> --title "<summary> (<KEY>)" --body "<professional summary, acceptance criteria, verification>"
```
Use `fix:` on `BUG/` branches, `feat:` otherwise. Capture the PR URL from `gh pr create`. Never force-push, never amend unrelated commits. If push or PR creation fails, report the exact error and stop before touching Jira.

## 8. Move the ticket and post the PR link
One command transitions the issue to `In Review` and posts a professional comment containing the branch, PR URL, verification summary, and a review request:
```bash
npm run ticket-wf -- pr <KEY> <PR_URL> --notes "<verification summary>"
```
Do **not** move the ticket to `Done` until the PR is merged and the user confirms. On confirmation:
```bash
npm run ticket-wf -- status <KEY> Done
```

## 9. Report
1–3 lines: ticket key, branch, PR URL, Jira status, verification result.

## Token discipline
- First tool call is always `npm run ticket -- <arg>`; use `npm run ticket-wf -- ...` for branch/status/comment/PR link.
- Never paste raw MCP schemas, `tools/list`, OAuth tokens, or full ticket dumps into context.
- Cap noisy output, load one skill at a time (`mcp-shortcuts`, `verify-app`, `token-frugal`), stop on pass.
