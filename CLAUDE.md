@AGENTS.md

# Project rules (low token)

- Testing: load `verify-app` (lean ladder: typecheck/lint → build → `npm run test:smoke` → browser). Browser tools: `playwright` MCP (`.mcp.json`), `webapp-testing`, or `playwright-cli`.
- Token budget: load `token-frugal` for any multi-step or test-heavy task. Default: narrow reads (`rg -n`, `sed -n`), capped command output, no screenshots unless asked, 1–3 line final answers.
- MCP servers: `shadcn` (registry) and `playwright` (headless, compact text snapshots). Enable extra Playwright `--caps` only when needed.
