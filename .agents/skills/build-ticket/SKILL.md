---
name: build-ticket
description: Build a Jira ticket end-to-end with OpenSpec and the analyst, developer, tester and reviewer agents. Use for /build-ticket <ticket-key-or-url>. Writes a spec, waits for approval, implements, tests, reviews, commits, opens a PR and updates Jira.
argument-hint: <ticket-key-or-url>
---

# /build-ticket — end-to-end ticket delivery

Input: `$ARGUMENTS` — a Jira key (`PROJ-123`), a bare number (`2`), or a Jira browse URL. If absent or ambiguous, ask for the exact ticket once.

Hard gates: **never skip the spec-approval gate or the human code-review gate** unless the user explicitly says to skip them. Be concise, factual, and professional in all commits, PR text, and Jira comments.

## 1. Analyze and write the spec
Pick the app folder `projects/<app>`: the only folder in `projects/`, or `projects/todo` if there is none yet. If there are several and the ticket does not say which, ask.

Run the `analyst` agent with the ticket key and app folder. It reads the ticket, creates `projects/<app>/openspec/` if missing, and writes `projects/<app>/openspec/changes/<key-lowercase>-<short-title>/` (`proposal.md`, `specs/`, `design.md`, `tasks.md`).

- `STATUS: QUESTIONS`: show the questions it posted to Jira and **stop**. Re-run `/build-ticket` once they are answered.
- If an active change for this ticket already exists, do not write it again: go to step 2.

## 2. Spec approval gate
Show at most 10 lines: scope, acceptance criteria, assumptions, spec path, and branch name from `npm run -s ticket-wf -- branch <KEY> --dry`. Then **stop until the engineer explicitly approves**. Do not create branches, write app code or move the ticket before that. Send requested changes back to `analyst` and ask again.

## 3. Start the branch and ticket status
After approval:
```bash
npm run ticket-wf -- branch <KEY>      # checks out BUG/<KEY> or feat/<KEY> from origin/main
npm run ticket-wf -- status <KEY> "In Progress"
```
The new spec files carry over to the branch. If the tree is dirty with other work, ask the user to commit or stash it first. Never stash or discard user changes silently.

## 4. Implement
Run the `developer` agent with the app folder and change name. Pass paths, not file contents, to every agent.

## 5. Test and review
1. Run `tester` with the app folder, change name and ticket key. It must return `PASS` with a test for every criterion.
2. Run `reviewer` with the app folder and change name. It must return `VERDICT: PASS`.
3. Send failures or blockers to `developer`, then re-run the check that failed (and `tester` after any app code change). After 3 failed rounds, stop and report.

Record a one-line verification summary (commands, pass/fail, test count). Never continue with a failing check.

## 6. Human code review gate
Show `git diff --stat`, the key changes, and the verification summary. **Stop and ask the human to review the code** and confirm it is ready to commit/push. If they request changes, implement, re-verify, and ask again.

## 7. Commit, push, pull request
Only after explicit human approval, first archive the change so the PR includes it: run `/openspec-archive-change <change>` from `projects/<app>`. The approval covers syncing, so choose "Sync now". Then:
```bash
git status --short
git add <explicit ticket files, including projects/<app>/openspec>
git commit -m "<KEY>: <summary>"
git push -u origin <branch>
gh pr create --base main --head <branch> --title "<KEY>: <summary>" --body "<professional summary, acceptance criteria, verification>"
```
The commit message must start with the ticket key. Capture the PR URL from `gh pr create`. Never force-push, never amend unrelated commits. If push or PR creation fails, report the exact error and stop before touching Jira.

## 8. Move the ticket and post the PR link
One command transitions the issue to `In Review` and posts a professional comment containing the branch, PR URL, verification summary, and a review request:
```bash
npm run ticket-wf -- pr <KEY> <PR_URL> --notes "Commit <commit ID>. <verification summary>"
```
Do **not** move the ticket to `Done` until the PR is merged and the user confirms. On confirmation:
```bash
npm run ticket-wf -- status <KEY> Done
```

## 9. Report
1–3 lines: ticket key, branch, PR URL, Jira status, verification result.
