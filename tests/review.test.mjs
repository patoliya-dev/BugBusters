import { describe, expect, it } from "vitest";
import { parseGithubUrl } from "../scripts/review.mjs";

const repo = { owner: "acme", repo: "shop" };

describe("parseGithubUrl", () => {
  it.each([
    ["https://github.com/acme/shop/pull/12", { kind: "pr", number: 12 }],
    ["https://github.com/acme/shop/pull/12/files?w=1#diff-1", { kind: "pr", number: 12 }],
    ["github.com/acme/shop/pull/12", { kind: "pr", number: 12 }],
    ["https://github.com/acme/shop/commit/abc1234", { kind: "commit", sha: "abc1234" }],
    ["https://github.com/acme/shop/compare/main...feat/x", { kind: "compare", base: "main", head: "feat/x" }],
    ["https://github.com/acme/shop/compare/feat/x", { kind: "compare", base: null, head: "feat/x" }],
    ["https://github.com/acme/shop/tree/feat/x", { kind: "branch", ref: "feat/x" }],
    ["https://github.com/acme/shop.git", { kind: "repo" }],
  ])("parses %s", (url, expected) => {
    expect(parseGithubUrl(url)).toEqual({ ...repo, ...expected });
  });

  it.each([
    ["https://gitlab.com/acme/shop/pull/1", "Not a github.com URL"],
    ["https://github.com.evil.test/acme/shop", "Not a github.com URL"],
    ["https://github.com/acme", "owner and a repository"],
    ["https://github.com/acme/shop/issues/3", "Unsupported GitHub URL"],
    ["https://github.com/acme/shop/pull/abc", "Unsupported GitHub URL"],
    ["https://github.com/acme/shop/tree/--upload-pack=x", "Invalid branch"],
    ["https://github.com/acme/shop/compare/main...bob:fix", "across forks"],
  ])("rejects %s", (url, message) => {
    expect(() => parseGithubUrl(url)).toThrow(message);
  });
});
