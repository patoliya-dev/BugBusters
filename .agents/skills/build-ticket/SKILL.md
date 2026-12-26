---
name: build-ticket
description: Build a Jira ticket end-to-end. Fetches the ticket, plans with approval, then uses developer, QA and reviewer subagents to implement and check it, asks for human code review, commits, opens a PR, and updates Jira with the PR link.
argument-hint: <ticket-key-or-url>
---

# /build-ticket — end-to-end ticket delivery

Input: `$ARGUMENTS` — a Jira key (`KAN-2`), a bare number (`2`), or a Jira browse URL. If absent or ambiguous, ask for the exact ticket once.

Hard gates: **never skip the plan-approval gate or the human code-review gate** unless the user explicitly says to skip them. Be concise, factual, and professional in all commits, PR text, and Jira comments.

## Subagent rules
You coordinate; the subagents in `.claude/agents/` do the work: `developer` (code), `qa` (tests), `reviewer` (read-only review).
- They cannot see this conversation or talk to the user. Give each one the ticket's description and acceptance criteria **word for word**, the approved plan, the project directory, and any user decisions. Paste the source text, not your summary of it.
- Run them one at a time in the foreground, because each depends on the previous one.
- Do not tell `qa` or `reviewer` that the code works or what you expect them to find.
- Treat their reports as claims: check them against `git diff` and the real command output before repeating them.
- If one returns a question, ask the user. Do not answer it with a guess.
- If these agent types are unavailable, use `general-purpose` with the matching file from `.claude/agents/` as its instructions, and tell the user.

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
Read only the files the ticket touches (`rg -n` to locate, `sed -n 'A,Bp'` to read). Confirm which `projects/<name>/` the ticket belongs to; if that is unclear or the project does not exist, ask. Mention only files and scripts you have confirmed exist, and list anything the ticket leaves unclear as an open question. Present a compact plan:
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

## 4. Implement → `developer`
Spawn `developer` with the brief described above. Changes must stay within the ticket. Never commit `.env`, credentials, lockfile churn from unrelated work, or generated `.next/` artifacts.

When it returns, compare `git status --short` and `git diff --stat` with its report.

## 5. Check independently → `qa`, then `reviewer`
1. Spawn `qa` with the requirements, project directory and changed files.
2. Spawn `reviewer` with the requirements, approved plan and project directory. Confirm `git status --short` is the same before and after it runs.
3. Send confirmed bugs and findings back to `developer`, then re-run whichever check failed. Allow at most 2 fix rounds; if something still fails, stop and show the user.
4. Run the project's final checks yourself (typecheck, lint, tests, and build when routing, layout or dependencies changed), using the scripts that exist in its `package.json`. Record a one-line summary of commands, results and test count.

Do not proceed with a failing check. Report any criterion marked NOT VERIFIED as exactly that.

## 6. Human code review gate
Show `git diff --stat`, the key changes, each acceptance criterion with its evidence, the verification summary, and any unresolved finding. **Stop and ask the human to review the code** and confirm it is ready to commit/push. If they request changes, implement, re-verify, and ask again.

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
