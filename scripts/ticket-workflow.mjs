// Ticket-to-branch / status / PR-comment workflow via the connected Atlassian MCP.
// Usage:
//   node scripts/ticket-workflow.mjs branch  PROJ-123 [--dry] [--base origin/main]
//   node scripts/ticket-workflow.mjs status  PROJ-123 "In Progress"
//   node scripts/ticket-workflow.mjs comment PROJ-123 --body "..." | --file notes.md | < stdin
//   node scripts/ticket-workflow.mjs pr      PROJ-123 https://github.com/.../pull/12 [--notes "..."]
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { createAtlassianMcp } from "./mcp-client.mjs";
import { blockingChanges, branchNameForType, fieldName } from "./ticket-utils.mjs";

const [cmd, key, ...rest] = process.argv.slice(2);
const usage = `Usage: node scripts/ticket-workflow.mjs <branch|status|comment|pr> <KEY> [args]
  branch  <KEY> [--dry] [--base <ref>]   BUG/<KEY> for Bug, feat/<KEY> otherwise
  status  <KEY> <STATUS>                 To Do | In Progress | In Review | Done
  comment <KEY> --body <text> | --file <path> | stdin
  pr      <KEY> <PR_URL> [--notes <text>] [--status <STATUS>]`;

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

async function getIssueType(mcp) {
  const res = await mcp.call("getJiraIssue", {
    cloudId: await mcp.cloudId(),
    issueIdOrKey: ISSUE_KEY,
    fieldsByKeys: true,
    fields: ["summary", "issuetype"],
    view: "compact",
  });
  const f = res?.data?.fields || res?.fields || {};
  return {
    summary: f.summary || "",
    type: fieldName(f.issuetype) === "—" ? "Feature" : fieldName(f.issuetype),
  };
}

async function setStatus(mcp, status) {
  const res = await mcp.call("transitionJiraIssue", {
    cloudId: await mcp.cloudId(),
    issueIdOrKey: ISSUE_KEY,
    targetStatus: { name: status },
  });
  return res?.data?.status?.name || res?.status?.name || status;
}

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
  const mcp = await createAtlassianMcp();

  if (cmd === "branch") {
    const { type } = await getIssueType(mcp);
    const branch = branchNameForType(type, ISSUE_KEY);
    if (rest.includes("--dry")) {
      console.log(branch);
      return;
    }
    const dirty = blockingChanges(git(["status", "--porcelain", "-uall"]));
    if (dirty.length) die("Working tree has uncommitted changes; commit or stash them before switching branches.");
    const current = git(["rev-parse", "--abbrev-ref", "HEAD"]);
    if (current === branch) {
      console.log(branch);
      return;
    }
    const base = getValue("--base") || (gitTry(["rev-parse", "--verify", "origin/main"]) ? "origin/main" : "main");
    git(["checkout", "-b", branch, base]);
    console.log(`${branch} (from ${base})`);
    return;
  }

  if (cmd === "status") {
    const status = rest.find((arg) => !arg.startsWith("--"));
    if (!status) die("Pass a target status, e.g. In Progress");
    console.log(`${ISSUE_KEY} -> ${await setStatus(mcp, status)}`);
    return;
  }

  if (cmd === "comment") {
    let body = getValue("--body");
    const file = getValue("--file");
    if (file) body = fs.readFileSync(file, "utf8");
    if (body === undefined && !process.stdin.isTTY) body = fs.readFileSync(0, "utf8");
    const res = await addComment(mcp, body);
    console.log(`commented on ${ISSUE_KEY}${res?.data?.commentId ? ` (${res.data.commentId})` : ""}`);
    return;
  }

  if (cmd === "pr") {
    const prUrl = rest.find((arg) => /^https?:\/\//.test(arg));
    if (!prUrl) die("Pass the pull request URL");
    const notes = getValue("--notes") || "";
    const targetStatus = getValue("--status") || "In Review";
    const branch = git(["rev-parse", "--abbrev-ref", "HEAD"]);
    const landed = await setStatus(mcp, targetStatus);
    const body = [
      "Implementation complete and ready for review.",
      "",
      `- Branch: \`${branch}\``,
      `- Pull Request: ${prUrl}`,
      `- Status: moved to **${landed}**`,
      ...(notes.trim() ? ["", "Verification:", notes.trim()] : []),
      "",
      "Please review the pull request and share feedback on this ticket.",
    ].join("\n");
    await addComment(mcp, body);
    console.log(`${ISSUE_KEY} -> ${landed}; PR link posted: ${prUrl}`);
    return;
  }

  die(`Unknown command: ${cmd}`);
}

main().catch((err) => die(err.message));
