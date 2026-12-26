---
name: verify-app
description: Test this Next.js 16 + shadcn app with minimal tokens. Use after code changes, when asked to test/verify/check the app, or before handing off a fix.
---

# Verify this app (low-token ladder)

Stop at the first level that answers the question. Do not run every level by default.

1. **Static + unit tests (default for any edit)** — one command, capped output:
   `npm run typecheck && npm run lint && npm test 2>&1 | tail -n 40`
   When writing/fixing tests, load `vitest-testing` first; run a single file while iterating (`npx vitest run tests/<name>.test.mjs`).
2. **Build (only when routing, layout, fonts, deps, or `next.config.ts` changed):**
   `npm run build 2>&1 | tail -n 40`
3. **HTTP smoke (when runtime matters):** `npm run build && npm run test:smoke`
   Prints one line: `PASS` / `FAIL` with the failing check. Set `BASE_URL=http://localhost:3000` to test an already-running server instead of spawning one.
4. **Browser / UI (only when behavior or visuals changed):**
   - Preferred: `playwright` MCP — `browser_navigate` to `http://localhost:3000`, then `browser_find` or `browser_snapshot` with `depth`/`target`. No screenshots unless a visual bug is reported.
   - Scripted check: use the `webapp-testing` skill's `scripts/with_server.py --help`, then a short Python Playwright script (`wait_for_load_state('networkidle')`, headless Chromium, always close).
   - Interactive debugging: `playwright-cli` skill.

## What to assert on the default page

- `GET /` → 200, `<h1>Project ready!</h1>`, `Button` rendered.
- `GET /favicon.ico` → 200.
- Zero console errors / hydration warnings; dark-mode toggle (`d`) works.
- For new components: role-based selectors (`getByRole`), one happy path + one failure/edge case.

## Token rules

- Cap noisy output (`| tail -n 40`); never `cat` lockfiles, `.next/`, or `node_modules/`.
- Read files narrowly: `rg -n <symbol> <path>` then `sed -n 'A,Bp'`.
- Close the browser / stop spawned servers when done. Report result in 1–3 lines.
