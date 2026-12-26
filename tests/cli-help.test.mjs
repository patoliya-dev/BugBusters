import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";

const runHelp = (script) =>
  execFileSync(process.execPath, [script, "--help"], { encoding: "utf8", timeout: 5000 });

describe("CLI help (offline)", () => {
  it.each([
    ["scripts/ticket.mjs", "--search"],
    ["scripts/ticket-workflow.mjs", "BUG/<KEY>"],
    ["scripts/mcp.mjs", "--schema"],
    ["scripts/project.mjs", "CATALOG.md"],
    ["scripts/review.mjs", "github-url"],
  ])("%s prints usage without calling Jira", (script, expected) => {
    expect(runHelp(script)).toContain(expected);
  });
});
