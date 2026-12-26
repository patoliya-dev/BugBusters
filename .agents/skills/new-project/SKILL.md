---
name: new-project
description: Start a new project under projects/<name>/. Asks for basic details and tech stack, writes PRDs to projects/<name>/prd/, reviews them with the user in a few questions, then builds each milestone with OpenSpec and the developer, tester and reviewer agents. Use for /new-project [name].
argument-hint: "[project-name] [short description]"
---

# /new-project — from idea to working project

Input: `$ARGUMENTS` — optional name and description. Never ask for something the user already told you.

**Question budget:** the basics, one stack step, then at most 2 review rounds of at most 3 questions. Ask only when the answer changes what gets built. For everything else, choose a sensible default and record it as an assumption. Fewer questions is better.

**Hard gate:** no scaffolding, installs or code until the user approves the PRD.

## 1. Basics (one message)
Ask for whatever is missing: the project name, and in a few sentences what it does, who uses it, and the must-have features.

Convert the name to kebab-case (`a-z`, `0-9`, `-`). If `projects/<name>/` exists, ask for another name; never overwrite it.

## 2. Tech stack
Use `AskUserQuestion`, with a recommendation based on the basics:
- **Next.js full-stack** — one app for frontend and backend
- **Separate frontend and backend**
- **Backend / API only**
- **Something else** — the user describes it

Then make at most one follow-up `AskUserQuestion` call covering only what is still open: frontend framework, backend framework, database. Skip it if there is nothing to decide.

## 3. Write the PRDs
Create these in `projects/<name>/prd/`. Keep them short, and leave out a file that does not apply:

| File | Contents |
|---|---|
| `01-overview.md` | Problem, users, goals, out of scope |
| `02-features.md` | Each feature with an ID (`F1`, `F2`…), priority and testable acceptance criteria |
| `03-architecture.md` | Stack, folder layout, integrations, auth, environment variable names |
| `04-data-and-api.md` | Entities, relations, endpoints |
| `05-milestones.md` | Small ordered milestones, each listing its feature IDs; M1 is the smallest working version |
| `06-decisions.md` | User's answers in their own words, assumptions, open questions |

Mark anything the user did not say as `Assumption:`. Never present a guess as a requirement.

## 4. Review with the user
1. Re-read the PRDs against the user's answers. Fix contradictions, criteria that cannot be tested, and anything the user did not say that is not marked `Assumption:`.
2. Give the user a short summary: features, stack, milestones, key assumptions, and the PRD path.
3. Ask the questions that matter most, at most 3 and each with a recommended answer. If there are none, go straight to approval.
4. Update the PRDs with the answers. Run a second round only if the answers opened a new decision; after that, record what is left as assumptions.
5. **Stop and ask the user to approve the PRD.** Changes they request at this point are always welcome and do not count against the question budget.

## 5. Set up the project
After approval:
- If the working tree has unrelated changes, ask the user to commit or stash them. Then create `feat/<name>-setup` from an up-to-date `main`.
- Check the current official scaffolder and its flags (`--help` or docs) instead of relying on memory.
- Next.js or single app: code goes in `projects/<name>/`. Scaffolders often refuse a folder that already contains `prd/`, so scaffold into a temporary sibling folder, move the files in, and delete the temporary folder.
- Separate apps: `projects/<name>/frontend/` and `projects/<name>/backend/`.
- Leave no nested `.git`, and no agent config (`.claude/`, `AGENTS.md`, `CLAUDE.md`) inside the project.
- Add typecheck, lint, test and build scripts where the stack supports them, a `.env.example` without real values, and a short `README.md`.
- Run those scripts and fix failures before building features.

## 6. Build one milestone at a time
Start with M1. For each milestone:
1. If `projects/<name>/openspec/config.yaml` is missing, run `openspec init --tools none --no-animation projects/<name>` from the repo root.
2. From `projects/<name>`, use `openspec-propose` to write a change named `m<n>-<short-title>` from the milestone's PRD features. Copy the acceptance criteria exactly, put test tasks in a "Tests" section of `tasks.md`, and add nothing the PRD does not ask for. Run `openspec validate <change> --strict --no-interactive`. The approved PRD covers this spec; ask the user only if it needs a new decision.
3. Follow steps 4–6 of `.agents/skills/build-ticket/SKILL.md` (developer, tester, reviewer, human review). There is no Jira ticket: give `tester` `M<n>` as the key and skip every Jira step. Tell each agent to take the stack from `prd/03-architecture.md`.
4. After the user approves the code and the commit message, archive the change with `openspec-archive-change` and commit. Push or open a PR only if they ask. Then continue with the next milestone.

If a request changes the scope, update the PRD first.
