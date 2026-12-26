---
name: vitest-testing
description: Write and run Vitest test cases in this repo. Load when adding, updating, or fixing tests, or when a Jira ticket requires automated test coverage.
---

# Vitest test cases (low token)

## Setup already in place
- The repo root (shared tools) and each `projects/<app>/` have their own `vitest.config.ts`, `tests/` and `bun run test`. Run tests from the folder they belong to.
- Run one file while iterating: `bunx vitest run tests/<name>.test.mjs 2>&1 | tail -n 30`.

## Writing tests
1. **Pure logic first.** If behavior is buried in a CLI entrypoint that calls Jira/network at import time, extract pure helpers (see `scripts/ticket-utils.mjs`) and test those. Unit tests make no real Atlassian, GitHub, database or HTTP calls. App acceptance tests are separate: they call the running app over HTTP on a free port with a throwaway database.
2. **File naming:** `tests/<area>.test.mjs` for scripts/Node, `tests/<area>.test.ts(x)` for app code. Import `{ describe, expect, it, vi, beforeEach, afterEach }` from `"vitest"`.
3. **Cover three paths per unit:** happy path, edge case (nullish/empty/truncation), and error path (rejected promise / thrown message). Assert behavior and user-visible output, not private internals. No snapshot files.
4. **Stub I/O cleanly:** replace `globalThis.fetch` with `vi.fn()` returning minimal response objects (`{ ok, status, headers: new Headers(), text: async () => ... }`) and restore the original in `afterEach`. For credential lookup, point `process.env.HOME` at a temp dir and restore it. For CLI wiring, use `execFileSync(process.execPath, [script, "--help"])` (offline).
5. **Never leak secrets.** Never read, log, or snapshot `~/.claude/.credentials.json` or `.env`; assert error messages don't contain token values.
6. **Verify:** run the new test file until green, then `bun run test`. For an app, finish with `verify-app`.

## Template
```js
import { afterEach, describe, expect, it, vi } from "vitest";
import { helper } from "../scripts/my-module.mjs";

describe("helper", () => {
  it("handles the happy path", () => {
    expect(helper("input")).toBe("expected");
  });

  it("handles nullish input", () => {
    expect(helper(null)).toBe("");
  });

  it("surfaces errors clearly", async () => {
    const original = globalThis.fetch;
    globalThis.fetch = vi.fn(async () => ({ ok: false, status: 500, text: async () => "boom" }));
    try {
      await expect(helper("bad")).rejects.toThrow(/boom/);
    } finally {
      globalThis.fetch = original;
    }
  });
});
```
