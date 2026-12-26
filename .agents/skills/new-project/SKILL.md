---
name: new-project
description: Start a new project under projects/<name>/. Asks for basic details and tech stack, writes PRDs to projects/<name>/prd/, reviews them with the user in a few questions, then builds each milestone with OpenSpec and the developer, tester and reviewer agents. Use for /new-project [name].
argument-hint: "[project-name] [short description]"
---

# /new-project — from idea to working project

Input: `$ARGUMENTS` — optional name and description. Never ask for something the user already told you.

**Question budget:** the basics, one stack step, one design step if there is a UI, then at most 2 review rounds of at most 3 questions. Ask only when the answer changes what gets built. For everything else, choose a sensible default and record it as an assumption. Fewer questions is better.

**Hard gate:** no scaffolding, installs or code until the user approves the PRD.

## Keep the flow moving
Follow "Keep the flow moving" in `.agents/skills/build-ticket/SKILL.md`: the user never has to type "continue", approvals are `AskUserQuestion` choices, and agents run in the foreground. Free-text answers, such as the basics, are asked in chat.

## 1. Basics (one message)
Ask for whatever is missing: the project name, and in a few sentences what it does, who uses it, and the must-have features.

In the same message, add the questions from the matching row that the user has not answered, at most 3:

| Kind of project | Ask about |
|---|---|
| Web app | Sign-in and roles; what data is saved and who can see it; similar app or site they like |
| Landing or marketing site | Goal of the page; sections; existing brand, logo or copy |
| Dashboard or admin | Where the data comes from; key numbers or tables; who may edit |
| API or backend | Who calls it; auth; expected load or limits |
| CLI, bot or automation | What triggers it; inputs and outputs; where it runs |

Convert the name to kebab-case (`a-z`, `0-9`, `-`). If `projects/<name>/` holds only a `prd/` folder, its PRD is waiting for review: go to step 4.5. Otherwise, if `projects/<name>/` exists, or `<name>` is already a slash command or skill, ask for another name; never overwrite it. The name becomes the project's own command, `/<name>`.

## 2. Tech stack
Use `AskUserQuestion`, with a recommendation based on the basics:
- **Next.js full-stack** — one app for frontend and backend
- **Separate frontend and backend**
- **Backend / API only**
- **Something else** — the user describes it

Then make at most one follow-up `AskUserQuestion` call covering only what is still open: frontend framework, backend framework, database. Skip it if there is nothing to decide.

### Design (React or other shadcn-supported UI only)
Use `AskUserQuestion`:
- **Design it on shadcn/create**: the user opens https://ui.shadcn.com/create, picks style, colours, font and icons, and pastes back the preset code or the command it gives
- **Pick for me** (recommended if they have no preference): choose a preset that suits the project and record it as an assumption
- **I have a brand or reference**: the user gives colours, a site or a design file
- **No shadcn/ui**

From a pasted command, take only the preset code and the `--template`, `--base`, `--rtl` and `--pointer` options; do not run it as pasted. Check the code with `bunx --bun shadcn@latest preset decode <code>`. Record the preset, base and template in `03-architecture.md`. If the template conflicts with the chosen stack, ask which one wins.

### Skills
Once the stack is known, use the `find-skills` skill to look for skills that fill a real gap for this project. First check what `.agents/skills/` already has; UI design, review and motion are covered. Suggest at most 3 with source, install count and audit result, together with the step 4 questions. If nothing is clearly useful, say nothing. Install only what the user picks, after the PRD is approved, from the repo root: `bunx skills add <owner/repo> --skill <skill> -a claude-code -p`.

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
| `07-design.md` | UI projects only: the look and feel (see below) |

For a UI project, follow `.agents/skills/frontend-design/SKILL.md` to write `07-design.md`: colours as named hex values for light and dark, fonts and type scale, spacing and corner radius, layout sketch of the main screens, motion, tone of the text, and the one memorable element. Fit it to this product and its users, not a generic template. The user's brand, reference or shadcn/create choices always win. Include the look in the step 4 summary.

Mark anything the user did not say as `Assumption:`. Never present a guess as a requirement.

## 4. Review with the user
1. Re-read the PRDs against the user's answers. Fix contradictions, criteria that cannot be tested, and anything the user did not say that is not marked `Assumption:`.
2. Give the user a short summary: features, stack, milestones, key assumptions, and the PRD path.
3. Ask the questions that matter most, at most 3 and each with a recommended answer. If there are none, go straight to approval.
4. Update the PRDs with the answers. Run a second round only if the answers opened a new decision; after that, record what is left as assumptions.
5. **Ask with `AskUserQuestion`: "The PRD is ready in `projects/<name>/prd/`. Have you reviewed it?"** Link each PRD file first so the user can open it. Options:
   - **Yes, continue**: this is the approval. Start step 5 at once, with no further confirmation.
   - **I want changes**: ask what to change, update the PRD, then ask this question again.
   - **Not yet**: end the turn and say that `/new-project <name>` picks up from here.

   Changes they request at this point are always welcome and do not count against the question budget.

## 5. Set up the project
After approval:
- If the working tree has unrelated changes, ask the user to commit or stash them. Then create `feat/<name>-setup` from an up-to-date `main`.
- Check the current official scaffolder and its flags (`--help` or docs) instead of relying on memory.
- With shadcn/ui, scaffold with its CLI, which also creates the app: `bunx --bun shadcn@latest init --preset <code> --template <template> --name <name> --no-monorepo -y`, plus any recorded options. Without a preset code, pass `--base` and a named preset. Read `.agents/skills/shadcn/SKILL.md` before writing UI, then apply the colours, fonts and radius from `07-design.md` as theme variables.
- The UI skills are shared from the repo root, so a new project has them already. If one named in `coding-standards` is missing, run `bunx skills install` from the repo root to restore it from `skills-lock.json`.
- Next.js or single app: code goes in `projects/<name>/`. Scaffolders often refuse a folder that already contains `prd/`, so scaffold into a temporary sibling folder, move the files in, and delete the temporary folder.
- Separate apps: `projects/<name>/frontend/` and `projects/<name>/backend/`.
- Leave no nested `.git`, and no agent config (`.claude/`, `AGENTS.md`, `CLAUDE.md`) inside the project.
- Add typecheck, lint, test and build scripts where the stack supports them, a `.env.example` without real values, and a short `README.md`.
- Run those scripts and fix failures before building features.
- From the repo root, create the project's command and catalog:
  ```bash
  bun run --silent project command <name> --about "<one-line description>"
  bun run --silent project catalog <name>
  ```
  Fill in the catalog's Notes in a few lines. Commit `.agents/skills/<name>/`, `.claude/skills/<name>` `CATALOG.md` and `.cbmignore` with the setup. Tell the user that `/<name>` now works, for example `/<name> PROJ-123` for a ticket; if it is not in the `/` menu yet, restart Claude Code.

## 6. Build one milestone at a time
Start with M1. For each milestone:
1. If `projects/<name>/openspec/config.yaml` is missing, run `openspec init --tools none --no-animation projects/<name>` from the repo root.
2. From `projects/<name>`, use `openspec-propose` to write a change named `m<n>-<short-title>` from the milestone's PRD features. Copy the acceptance criteria exactly, put test tasks in a "Tests" section of `tasks.md`, and add nothing the PRD does not ask for. Run `openspec validate <change> --strict --no-interactive`. The approved PRD covers this spec; ask the user only if it needs a new decision.
3. Follow steps 4–6 of `.agents/skills/build-ticket/SKILL.md` (developer, tester, reviewer, human review). There is no Jira ticket: give `tester` `M<n>` as the key and skip every Jira step. Tell each agent to take the stack from `prd/03-architecture.md`.
4. After the user approves the code and the commit message, archive the change with `openspec-archive-change`, refresh the catalog (`bun run --silent project catalog <name>`, updating its Notes if they are out of date) and commit. Push or open a PR only if they ask. Then start the next milestone without asking, until all are done. At the code review of each milestone, offer: **Approve, commit and start the next milestone**, **Approve, commit and stop**, or **Request changes**.

If a request changes the scope, update the PRD first.
