@AGENTS.md

# Project rules (low token)

- Testing: load `verify-app` (lean ladder: typecheck/lint → build → `npm run test:smoke` → browser). Browser tools: `playwright` MCP (`.mcp.json`), `webapp-testing`, or `playwright-cli`.
- Token budget: load `token-frugal` for any multi-step or test-heavy task. Default: narrow reads (`rg -n`, `sed -n`), capped command output, no screenshots unless asked, 1–3 line final answers.
- MCP servers: `shadcn` (registry) and `playwright` (headless, compact text snapshots), `atlassian` (Jira/Confluence), `github` (PRs, Actions; needs `GITHUB_PAT` env var), `next-devtools` (errors/routes from the running `npm run dev`), `context7` (docs for libraries other than Next.js). Enable extra Playwright `--caps` only when needed.
