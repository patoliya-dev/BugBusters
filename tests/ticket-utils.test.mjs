import { describe, expect, it } from "vitest";
import {
  blockingChanges,
  branchNameForType,
  cleanText,
  extractIssueKey,
  fieldName,
  formatIssueLine,
  truncate,
} from "../scripts/ticket-utils.mjs";

describe("extractIssueKey", () => {
  it("reads a plain or lowercase Jira key", () => {
    expect(extractIssueKey("KAN-2")).toBe("KAN-2");
    expect(extractIssueKey("kan-12")).toBe("KAN-12");
    expect(extractIssueKey("PROJ_A-7")).toBe("PROJ_A-7");
  });

  it("extracts a key from a Jira URL", () => {
    expect(extractIssueKey("https://example.atlassian.net/browse/KAN-42?focusedCommentId=1")).toBe(
      "KAN-42"
    );
  });

  it("returns null for bare numbers and unrelated text", () => {
    expect(extractIssueKey("2")).toBeNull();
    expect(extractIssueKey("Add search to todos")).toBeNull();
    expect(extractIssueKey("")).toBeNull();
  });
});

describe("branchNameForType", () => {
  it("uses BUG/ for Bug issues", () => {
    expect(branchNameForType("Bug", "KAN-2")).toBe("BUG/KAN-2");
    expect(branchNameForType("bug", "kan-2")).toBe("BUG/KAN-2");
  });

  it("uses feat/ for non-bug issues", () => {
    expect(branchNameForType("Story", "KAN-2")).toBe("feat/KAN-2");
    expect(branchNameForType("Task", "KAN-3")).toBe("feat/KAN-3");
    expect(branchNameForType("Epic", "KAN-4")).toBe("feat/KAN-4");
    expect(branchNameForType("", "KAN-5")).toBe("feat/KAN-5");
  });
});

describe("cleanText", () => {
  it("normalises CRLF, hard line breaks and excessive blank lines", () => {
    expect(cleanText("first  \r\nsecond\r\n\r\n\r\n\r\nthird  ")).toBe("first\nsecond\n\n\nthird");
  });

  it("returns an empty string for nullish input", () => {
    expect(cleanText(undefined)).toBe("");
    expect(cleanText(null)).toBe("");
  });
});

describe("truncate", () => {
  it("keeps short text unchanged", () => {
    expect(truncate("short", 20)).toBe("short");
  });

  it("cuts long text and appends the hint", () => {
    expect(truncate("abcdef", 3, "... [more]")).toBe("abc\n... [more]");
  });
});

describe("fieldName and formatIssueLine", () => {
  it("resolves string, displayName, name and missing values", () => {
    expect(fieldName("To Do")).toBe("To Do");
    expect(fieldName({ displayName: "Nikheel K" })).toBe("Nikheel K");
    expect(fieldName({ name: "Story" })).toBe("Story");
    expect(fieldName(null)).toBe("—");
    expect(fieldName(undefined)).toBe("—");
  });

  it("formats a compact issue line with fallbacks", () => {
    expect(
      formatIssueLine({
        key: "KAN-2",
        fields: {
          summary: "Add search",
          status: { name: "To Do" },
          issuetype: { name: "Story" },
          priority: { name: "Medium" },
          assignee: { displayName: "Nikheel K" },
        },
      })
    ).toBe("KAN-2 [To Do] Story Medium (Nikheel K) - Add search");

    expect(formatIssueLine({ key: "KAN-3", fields: {} })).toBe(
      "KAN-3 [—] — — (—) - (no summary)"
    );
  });

  it("lets only new project OpenSpec files through the dirty check", () => {
    expect(blockingChanges("")).toEqual([]);
    expect(blockingChanges("?? projects/todo/openspec/config.yaml")).toEqual([]);
    const blocked = ["M CLAUDE.md", "?? openspec/config.yaml", "?? projects/todo/app/page.tsx", " M projects/todo/openspec/specs/a.md"];
    expect(blockingChanges(["?? projects/todo/openspec/changes/kan-1/tasks.md", ...blocked].join("\n"))).toEqual(blocked);
  });
});
