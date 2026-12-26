// Pure helpers shared by the ticket CLI scripts (unit-tested with Vitest).

export function extractIssueKey(input) {
  return String(input ?? "").match(/\b([A-Z][A-Z0-9_]+-\d+)\b/i)?.[1]?.toUpperCase() || null;
}

export function branchNameForType(issueType, key) {
  const prefix = /\bbug\b/i.test(String(issueType ?? "")) ? "BUG" : "feat";
  return `${prefix}/${String(key ?? "").toUpperCase()}`;
}

// Changed files that must block a branch switch. New OpenSpec files written before approval may carry over.
export function blockingChanges(porcelain) {
  return String(porcelain ?? "")
    .split("\n")
    .filter((line) => line.trim() && !/^\?\? "?projects\/[^/]+\/openspec\//.test(line));
}

export function cleanText(text) {
  return String(text ?? "")
    .replace(/\r\n/g, "\n")
    .replace(/ {2,}\n/g, "\n")
    .replace(/\n{4,}/g, "\n\n\n")
    .trim();
}

export function truncate(text, max = Infinity, hint = "... [truncated; use --full]") {
  const value = String(text ?? "");
  return value.length > max ? `${value.slice(0, max).trimEnd()}\n${hint}` : value;
}

export function fieldName(field) {
  return typeof field === "string" ? field : field?.displayName || field?.name || "—";
}

export function formatIssueLine(issue = {}) {
  const f = issue.fields || {};
  return [
    issue.key,
    `[${fieldName(f.status)}]`,
    fieldName(f.issuetype),
    fieldName(f.priority),
    `(${fieldName(f.assignee)})`,
    "-",
    f.summary || "(no summary)",
  ].join(" ");
}
