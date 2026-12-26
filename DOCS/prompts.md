# Key prompts

The main prompts used to build this workspace, in order. Long prompts are shortened, marked with `[...]`.

## 1. Jira scripts

> Create a `scripts/` directory at the repository root with token-efficient, reusable shell scripts (`.sh`) to support our `/build-ticket` workflow and reduce MCP/tool-chaining overhead. [...] NEVER hardcode Jira site URLs, project keys, emails, or API tokens.

Later replaced by the Node.js tools in `scripts/`.

## 2. OpenSpec, agents and skills

> Integrate OpenSpec into our workspace rules, agents, and skills so the `/build-ticket` workflow strictly follows our challenge definition and minimizes token usage. [...] PAUSE and wait for explicit human engineer approval before creating a branch or writing any code. [...] `Developer`, `Tester`, `Reviewer`: NEVER call Jira.

## 3. OpenSpec inside each project

> we dont want openspec at root level [...] for every new task add openspec in its project folder, init it there and do the openspec level planning and stuff there

## 4. One source for each rule

> Make sure there are no contradictions or duplicate data in repo so ai does not get confused or read same thing twice

## 5. No hard-coded Jira site

> remove hard code from there

Said about the Jira site and cloud ID in `scripts/mcp-client.mjs`.

## 6. Coding standards

> If not present then add md files for frontend, backend and other aspects with necessary code standards and other things that are to be followed by AI agents

## 7. Final check against the challenge

> Does everything currently in our repo match with what was specified in the previously shared definition file

> Except for final tag and openspec things do all the fixes after one last evaluation. Also agent to not commit any change automatically, human approval required all the time, and it should also not read any .env file

## Still to add

- _TODO: prompts for the first project setup, the Jira MCP connection, the first agent files, the Node.js ticket tools and `/new-project` (run in other sessions)._
- _TODO: the `/build-ticket` runs for tickets 1 and 2, with the approval replies._
