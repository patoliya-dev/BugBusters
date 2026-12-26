---
name: verify-app
description: Check that an app in projects/ works, with minimal tokens. Use after code changes, when asked to test/verify/check the app, or before handing off a fix.
---

# Verify an app (low-token ladder)

Run from `projects/<app>/`. Stop at the first level that answers the question.

1. **Static and tests (default for any edit):** `bun run typecheck && bun run lint && bun run test 2>&1 | tail -n 40`
2. **Build (when routing, layout, dependencies or `next.config.ts` changed):** `bun run build 2>&1 | tail -n 40`
3. **HTTP smoke (when runtime matters):** `bun run test:smoke`, after a build.
4. **Browser (only when UI changed):**
   - Preferred: `playwright` MCP. `browser_navigate` to `http://localhost:8080`, then `browser_find` or a scoped `browser_snapshot`. No screenshots unless a visual bug is reported.
   - Scripted check: `webapp-testing` skill. Interactive debugging: `playwright-cli` skill.
   - Expect zero console errors and hydration warnings. Use role-based selectors, with one happy path and one failure case.

Close the browser and stop any server you started.
