// Compact Jira ticket lookup via the connected Atlassian MCP.
// Usage:
//   npm run ticket -- PROJ-123
//   npm run ticket -- 2                     # resolves a bare ticket number
//   npm run ticket -- <jira-url>
//   npm run ticket -- --search "pagination" # compact search across Jira
//   npm run ticket -- --jql "project = PROJ AND status = 'To Do'"
//   npm run ticket -- PROJ-123 --full          # full description + all comments
//   npm run ticket -- PROJ-123 --json          # raw JSON
import { createAtlassianMcp } from "./mcp-client.mjs";
import {
  cleanText,
  extractIssueKey,
  fieldName,
  formatIssueLine,
  truncate,
} from "./ticket-utils.mjs";

const args = process.argv.slice(2);
const flags = new Set(["--full", "--json", "--help", "-h"]);
const valued = new Set(["--search", "--jql", "--comments", "--max-desc"]);
const opts = { comments: 5, maxDesc: 2400 };
let positional = [];

for (let i = 0; i < args.length; i++) {
  const arg = args[i];
  if (flags.has(arg)) opts[arg.replace(/^-+/, "")] = true;
  else if (valued.has(arg)) {
    const value = args[++i];
    if (value === undefined) die(`Missing value for ${arg}`);
    const key = arg.replace(/^-+/, "").replace(/-([a-z])/g, (_, ch) => ch.toUpperCase());
    opts[key] = key === "comments" || key === "maxDesc" ? Number(value) : value;
  } else if (arg.startsWith("--")) die(`Unknown option: ${arg}`);
  else positional.push(arg);
}

function die(message) {
  console.error(`ticket: ${message}`);
  process.exit(1);
}

if (opts.help || opts.h) {
  console.log(`Usage: node scripts/ticket.mjs <KEY|NUMBER|URL> [options]
       node scripts/ticket.mjs --search <text> [--full] [--json]
       node scripts/ticket.mjs --jql <jql> [--full] [--json]

Options:
  --full             Full description and up to 100 comments
  --comments N       Max recent comments (default 5)
  --max-desc N       Max description chars (default 2400)
  --json             Print raw JSON instead of compact text`);
  process.exit(0);
}

const clean = cleanText;
const cut = truncate;
const name = fieldName;

const dataOf = (res) => res?.data ?? res;

async function searchIssues(mcp, jql, maxResults = 30, fields = ["summary", "status", "issuetype", "priority", "assignee", "updated", "labels"]) {
  const res = await mcp.call("searchJiraIssuesUsingJql", {
    cloudId: await mcp.cloudId(),
    jql,
    maxResults,
    fields,
    view: "compact",
  });
  return dataOf(res)?.issues || [];
}

function printIssueList(issues) {
  if (!issues.length) return console.log("No issues found.");
  for (const issue of issues) console.log(formatIssueLine(issue));
}

async function main() {
  const mcp = await createAtlassianMcp();

  // 1. Search mode: --search <text> or --jql <jql>
  if (opts.search || opts.jql) {
    const jql = opts.jql || `text ~ "${String(opts.search).replace(/"/g, '\\"')}" ORDER BY updated DESC`;
    const issues = await searchIssues(mcp, jql, opts.full ? 100 : 30);
    if (opts.json) console.log(JSON.stringify(issues, null, 2));
    else printIssueList(issues);
    return;
  }

  if (!positional.length) die("Pass a ticket key (e.g. PROJ-123), a bare number, or --search <text>.");
  const input = positional.join(" ").trim();

  // 2. Extract key from URL or direct key input (case-insensitive).
  let key = extractIssueKey(input);

  // 3. Bare number: find recent issues whose key ends in -<number>.
  if (!key && /^\d+$/.test(input)) {
    const number = Number(input);
    const issues = await searchIssues(
      mcp,
      "updated >= -3650d ORDER BY updated DESC",
      100,
      ["summary", "status", "issuetype", "priority", "assignee", "updated"]
    );
    const matches = issues.filter((issue) => Number(issue.key.split("-").pop()) === number);
    if (matches.length === 1) key = matches[0].key;
    else if (matches.length > 1) {
      console.log(`Multiple issues end in -${number}:`);
      printIssueList(matches);
      return;
    } else {
      console.log(`No issue found ending in -${number}. Try a full key like PROJ-${number} or --search.`);
      return;
    }
  }

  if (!key) die(`Could not read a Jira key from "${input}". Use KEY, NUMBER, URL, or --search.`);

  const res = await mcp.call("getJiraIssue", {
    cloudId: await mcp.cloudId(),
    issueIdOrKey: key,
    view: "evidence",
  });
  const issue = dataOf(res);
  if (!issue?.key) {
    if (opts.json) console.log(JSON.stringify(res, null, 2));
    else console.log(`Ticket ${key} not found:`, JSON.stringify(res).slice(0, 300));
    return;
  }

  if (opts.json) {
    const comments = await mcp.call("listJiraIssueComments", {
      cloudId: await mcp.cloudId(),
      issueIdOrKey: issue.key,
      maxResults: opts.full ? 100 : opts.comments,
      orderBy: "-created",
      view: "compact",
    });
    console.log(JSON.stringify({ ...issue, comments: dataOf(comments)?.comments || [] }, null, 2));
    return;
  }

  const f = issue.fields || {};
  const url = `${(await mcp.site()).url}/browse/${issue.key}`;
  console.log(`${issue.key}  ${f.summary || "(no summary)"}`);
  console.log(
    `Status: ${name(f.status)} | Type: ${name(f.issuetype)} | Priority: ${name(f.priority)}`
  );
  console.log(
    `Assignee: ${name(f.assignee)} | Reporter: ${name(f.reporter)} | Updated: ${f.updated || "—"}`
  );
  if (f.labels?.length) console.log(`Labels: ${f.labels.join(", ")}`);
  console.log(`URL: ${url}`);

  const description = clean(f.description);
  if (description) console.log(`\nDescription:\n${cut(description, opts.full ? Infinity : opts.maxDesc)}`);

  const totalComments = f.comment?.total ?? 0;
  if (totalComments > 0) {
    const limit = opts.full ? 100 : Math.max(0, opts.comments);
    if (limit > 0) {
      const cRes = await mcp.call("listJiraIssueComments", {
        cloudId: await mcp.cloudId(),
        issueIdOrKey: issue.key,
        maxResults: limit,
        orderBy: "-created",
        view: "compact",
      });
      const comments = dataOf(cRes)?.comments || [];
      console.log(`\nComments (${totalComments}, newest ${comments.length}):`);
      for (const c of comments) {
        const body = clean(c.body).replace(/\n/g, "\n  ");
        console.log(`- ${name(c.author)} @ ${c.created}: ${cut(body, opts.full ? Infinity : 600)}`);
      }
    } else {
      console.log(`\nComments: ${totalComments} (use --comments N to read them)`);
    }
  }
}

main().catch((err) => {
  console.error(`ticket: ${err.message}`);
  process.exit(1);
});
