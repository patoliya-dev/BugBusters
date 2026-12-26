// Ticket branch and Jira comment helper.
// Usage:
//   node scripts/ticket-workflow.mjs branch  PROJ-123 [--dry] [--base origin/main]
//   node scripts/ticket-workflow.mjs comment PROJ-123 --body "..." | --file notes.md | < stdin
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { createAtlassianMcp } from "./mcp-client.mjs";
import { blockingChanges } from "./ticket-utils.mjs";

const [cmd, key, ...rest] = process.argv.slice(2);
const usage = `Usage: node scripts/ticket-workflow.mjs <branch|comment> <KEY> [args]
  branch  <KEY> [--dry] [--base <ref>]   create or resume branch <KEY>
  comment <KEY> --body <text> | --file <path> | stdin`;

function die(message) {
  console.error(`ticket-workflow: ${message}`);
  process.exit(1);
}

function git(args) {
  try {
    return execFileSync("git", args, { encoding: "utf8" }).trim();
  } catch (err) {
    die(`git ${args.join(" ")} failed: ${(err.stderr || err.message).trim().split("\n")[0]}`);
  }
}

function gitTry(args) {
  try {
    return execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return null;
  }
}

function getValue(flag) {
  const idx = rest.indexOf(flag);
  if (idx === -1) return undefined;
  const value = rest[idx + 1];
  if (!value || value.startsWith("--")) die(`Missing value for ${flag}`);
  return value;
}

if (!cmd || cmd === "--help" || cmd === "-h") {
  console.log(usage);
  process.exit(0);
}
if (!key || !/^[A-Z][A-Z0-9_]*-\d+$/i.test(key)) die(`Expected a Jira key like PROJ-123, got "${key || ""}"`);
const ISSUE_KEY = key.toUpperCase();

async function addComment(mcp, body) {
  if (!body?.trim()) die("Comment body is empty");
  return mcp.call("addOrEditJiraIssueComment", {
    cloudId: await mcp.cloudId(),
    issueIdOrKey: ISSUE_KEY,
    commentBody: body.trim(),
    contentFormat: "markdown",
  });
}

async function main() {
  if (cmd === "branch") {
    if (rest.includes("--dry")) {
      console.log(ISSUE_KEY);
      return;
    }
    if (git(["rev-parse", "--abbrev-ref", "HEAD"]) === ISSUE_KEY) {
      console.log(ISSUE_KEY);
      return;
    }
    const dirty = blockingChanges(git(["status", "--porcelain", "-uall"]));
    if (dirty.length) die("Working tree has uncommitted changes; commit or stash them before switching branches.");
    if (gitTry(["rev-parse", "--verify", `refs/heads/${ISSUE_KEY}`])) {
      git(["checkout", ISSUE_KEY]);
      console.log(`${ISSUE_KEY} (resumed)`);
      return;
    }
    const base = getValue("--base") || (gitTry(["rev-parse", "--verify", "origin/main"]) ? "origin/main" : "main");
    git(["checkout", "--no-track", "-b", ISSUE_KEY, base]);
    console.log(`${ISSUE_KEY} (from ${base})`);
    return;
  }

  if (cmd === "comment") {
    let body = getValue("--body");
    const file = getValue("--file");
    if (file) body = fs.readFileSync(file, "utf8");
    if (body === undefined && !process.stdin.isTTY) body = fs.readFileSync(0, "utf8");
    const res = await addComment(await createAtlassianMcp(), body);
    console.log(`commented on ${ISSUE_KEY}${res?.data?.commentId ? ` (${res.data.commentId})` : ""}`);
    return;
  }

  die(`Unknown command: ${cmd}`);
}

main().catch((err) => die(err.message));
