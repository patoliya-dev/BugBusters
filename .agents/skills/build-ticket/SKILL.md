---
name: build-ticket
description: Build a Jira ticket end-to-end with OpenSpec and the analyst, developer, tester and reviewer agents. Use for /build-ticket <ticket-key-or-url>. Writes a spec, waits for approval, implements, tests and reviews, then commits and comments on Jira once a human approves.
argument-hint: <ticket-key-or-url>
---

# /build-ticket — end-to-end ticket delivery

Input: `$ARGUMENTS` — a Jira key (`PROJ-123`), a bare number (`2`), or a Jira browse URL. If absent or ambiguous, ask for the exact ticket once.

Hard gates: a human approves the spec before any code, and approves **every commit and every Jira comment** after seeing its exact text. Never skip a gate, and never treat one approval as covering a later action. Keep commit messages and comments concise and factual.

## Keep the flow moving
The user should never have to type "continue".
- Go straight from one step to the next in the same turn. End the turn only when the work is finished, the user picks a stop option, or something only they can fix blocks it (say exactly what).
- Ask every question and approval with `AskUserQuestion`, then act on the answer at once. First show what they are deciding on with `send_to_user` if that tool exists, otherwise as normal text, and put the key facts in the question too. If `AskUserQuestion` is unavailable, ask in chat and wait.
- An unanswered, dismissed or unclear question is not approval. Never pass a gate on it.
- Run each agent in the foreground (`run_in_background: false`) and start the next step as soon as it returns. Agents cannot ask the user anything: when one returns questions or a blocker, ask the user yourself, then resume that agent with `SendMessage` (or a new run with the answers).

## 1. Analyze and write the spec
Pick the app folder `projects/<app>`: the only folder in `projects/`, or `projects/todo` if there is none yet. If there are several and the ticket does not say which, ask. When started from a project command such as `/todo <KEY>`, use that project.

If the folder exists, run `bun run --silent project catalog <app>` so its `CATALOG.md` is current.

Run the `analyst` agent with the ticket key and app folder. It reads the ticket, creates `projects/<app>/openspec/` if missing, and writes `projects/<app>/openspec/changes/<key-lowercase>-<short-title>/` (`proposal.md`, `specs/`, `design.md`, `tasks.md`).

- `STATUS: QUESTIONS`: ask the engineer with `AskUserQuestion` (at most 4 per call), using the options the analyst gave plus "Ask on Jira". Send the answers to `analyst` and carry on. Only if some must go to Jira, show the exact numbered comment, get approval, post it with `bun run --silent ticket-wf comment <KEY> --body "..."` and stop; re-run `/build-ticket` once they are answered.
- If an active change for this ticket already exists, do not write it again: go to step 2.

## 2. Spec approval gate
Show at most 10 lines: scope, acceptance criteria, assumptions, and spec path. Then ask: **Approve and build**, **Request changes**, or **Stop here**. Go on only after an explicit approval. Do not create a branch or write app code before that. Send requested changes back to `analyst` and ask again.

## 3. Start the branch
After approval, run `bun run --silent ticket-wf branch <KEY>`. It creates branch `<KEY>` from `origin/main`, or resumes it. The new spec files carry over. If the tree is dirty with other work, ask the user to commit or stash it first. Never stash or discard user changes yourself.

If `/<app>` does not exist yet, create it: `bun run --silent project command <app> --about "<one-line description>"`.

## 4. Implement
Run the `developer` agent with the app folder and change name. Pass paths, not file contents, to every agent.

## 5. Test and review
1. Run `tester` with the app folder, change name and ticket key. It must return `PASS` with a test for every criterion.
2. Run `reviewer` with the app folder and change name. It must return `VERDICT: PASS`.
3. Send failures or blockers to `developer`, then re-run the check that failed (and `tester` after any app code change). After 3 failed rounds, stop and report.

Record a one-line verification summary (commands, pass/fail, test count). Never continue with a failing check.

## 6. Human approval gate
Show `git diff --stat`, the key changes, the verification summary, and the exact text of:
- the commit message: `<KEY>: <summary>`
- the Jira comment: summary, branch, commit ID (filled in after the commit) and test result per criterion

If the UI changed, run the app, take screenshots at 1280px and 375px wide with `playwright-cli` into a temporary folder, fix anything that looks broken, and show them too.

Ask the human to approve the code, the commit and the comment: **Approve, commit and comment**, **Request changes**, or **Stop here**. Go on only after an explicit approval. If they request changes, go back to step 4 and ask again.

## 7. Commit and comment
Do only what was approved:
1. Archive the change: run `/openspec-archive-change <change>` from `projects/<app>`. The spec approval covers syncing, so choose "Sync now".
2. Refresh the catalog with `bun run --silent project catalog <app>`, and update its Notes if this ticket made them out of date.
3. `git add <explicit ticket files, including projects/<app>/openspec, CATALOG.md, .cbmignore and a new /<app> command>`, then `git commit -m "<KEY>: <summary>"`.
4. `bun run --silent ticket-wf comment <KEY> --body "<approved comment with the commit ID>"`. If it fails, report the error; the commit stands.

Do not push, merge, open a pull request or change the ticket's status. The engineer does that.

## 8. Report
1–3 lines: ticket key, branch, commit ID, test result.
