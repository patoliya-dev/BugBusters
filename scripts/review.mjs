#!/usr/bin/env node
// Fetch what a GitHub URL points at into a temporary clone, ready for review (used by /code-review).
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const USAGE = `Usage: bun run --silent review <github-url>

Accepts a pull request, commit, compare, branch (/tree/<branch>) or repository URL.
Clones into a temporary folder, never into this repo, and prints what to review.`;

const EXCLUDE = ["bun.lock", "bun.lockb", "package-lock.json", "yarn.lock", "pnpm-lock.yaml"].map(
  (file) => `:(exclude,glob)**/${file}`,
);
const MAX_BODY = 3000;

export function parseGithubUrl(input) {
  const text = String(input ?? "").trim();
  let url;
  try {
    url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
  } catch {
    throw new Error(`Not a URL: ${text}`);
  }
  if (!["github.com", "www.github.com"].includes(url.hostname)) throw new Error(`Not a github.com URL: ${text}`);

  const [owner, rawRepo, kind, ...rest] = url.pathname.split("/").filter(Boolean).map(decodeURIComponent);
  const repo = rawRepo?.replace(/\.git$/, "");
  const validName = /^[\w.-]+$/;
  if (!validName.test(owner ?? "") || !validName.test(repo ?? "")) throw new Error("The URL must name an owner and a repository.");
  const target = { owner, repo };

  if (!kind) return { ...target, kind: "repo" };
  if (kind === "pull" && /^\d+$/.test(rest[0] ?? "")) return { ...target, kind: "pr", number: Number(rest[0]) };
  if (kind === "commit" && /^[0-9a-f]{7,40}$/i.test(rest[0] ?? "")) return { ...target, kind: "commit", sha: rest[0] };
  if (kind === "tree" && rest.length) return { ...target, kind: "branch", ref: checkRef(rest.join("/")) };
  if (kind === "compare" && rest.length) {
    const parts = rest.join("/").split(/\.{2,3}/);
    if (parts.length > 2) throw new Error("Unsupported compare URL.");
    const [base, head] = parts.length === 2 ? parts : [null, parts[0]];
    return { ...target, kind: "compare", base: base && checkRef(base), head: checkRef(head) };
  }
  throw new Error("Unsupported GitHub URL. Use a pull request, commit, compare, branch or repository URL.");
}

function checkRef(ref) {
  if (ref.includes(":")) throw new Error("Comparing across forks is not supported. Use the pull request URL.");
  if (!/^[\w@][\w@./+#-]*$/.test(ref) || ref.includes("..")) throw new Error(`Invalid branch or commit name: ${ref}`);
  return ref;
}

function run(command, args, options = {}) {
  return execFileSync(command, args, {
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, GIT_TERMINAL_PROMPT: "0", GIT_LFS_SKIP_SMUDGE: "1" },
    ...options,
  }).trim();
}

function prepare(target) {
  const slug = `${target.owner}/${target.repo}`;
  const pr = target.kind === "pr" ? JSON.parse(run("gh", ["api", `repos/${slug}/pulls/${target.number}`])) : null;
  const dir = mkdtempSync(join(tmpdir(), "code-review-"));
  try {
    // The reviewed code is untrusted: no symlinks, no submodules, and nothing in it is run.
    run("git", [
      "clone", "-q", "--filter=blob:none", "--no-checkout",
      "-c", "core.symlinks=false",
      "-c", "credential.https://github.com.helper=!gh auth git-credential",
      `https://github.com/${slug}.git`, dir,
    ]);
    const git = (...args) => run("git", ["-C", dir, ...args]);
    const has = (rev) => {
      try {
        return git("rev-parse", "--verify", "-q", `${rev}^{commit}`);
      } catch {
        return null;
      }
    };
    const resolve = (ref) => {
      const sha = has(`refs/remotes/origin/${ref}`) ?? has(`refs/tags/${ref}`) ?? (/^[0-9a-f]{7,40}$/i.test(ref) ? has(ref) : null);
      if (!sha) throw new Error(`Branch, tag or commit not found in ${slug}: ${ref}`);
      return sha;
    };

    let base = null;
    let head;
    if (pr) {
      git("fetch", "-q", "origin", `refs/pull/${target.number}/head`);
      head = pr.head.sha;
      if (!has(pr.base.sha)) git("fetch", "-q", "origin", pr.base.sha);
      base = git("merge-base", pr.base.sha, head);
    } else if (target.kind === "commit") {
      if (!has(target.sha)) git("fetch", "-q", "origin", target.sha);
      head = has(target.sha);
      // A first commit has no parent: compare it with the empty tree.
      base = has(`${head}^`) ?? git("hash-object", "-t", "tree", "/dev/null");
    } else {
      const defaultHead = has("refs/remotes/origin/HEAD");
      if (!defaultHead) throw new Error(`${slug} has no commits.`);
      head = target.kind === "repo" ? defaultHead : resolve(target.kind === "branch" ? target.ref : target.head);
      const against = target.base ? resolve(target.base) : defaultHead;
      // The default branch has nothing to be compared with, so all of it is reviewed.
      if (target.kind === "compare" || head !== defaultHead) base = git("merge-base", against, head);
    }
    git("checkout", "-q", "--detach", head);
    return { slug, pr, dir, base, head, git };
  } catch (error) {
    rmSync(dir, { recursive: true, force: true });
    throw error;
  }
}

function report(target, { slug, pr, dir, base, head, git }) {
  const lines = [`REPO: ${slug}`, `KIND: ${target.kind}`, `DIR: ${dir}`, `HEAD: ${head}`];
  if (base) {
    lines.push(`BASE: ${base}`, `DIFF: git -C ${dir} diff ${base} ${head}`);
  } else {
    lines.push("BASE: none (review the whole codebase)", `FILES: ${git("ls-files").split("\n").filter(Boolean).length}`);
  }
  if (pr) {
    const state = pr.merged ? "merged" : pr.draft ? "draft" : pr.state;
    const body = (pr.body ?? "").trim();
    lines.push(
      `PR: #${pr.number} ${pr.title}`,
      `STATE: ${state} | AUTHOR: ${pr.user?.login ?? "unknown"} | ${pr.head.ref} -> ${pr.base.ref}`,
      "",
      "DESCRIPTION (untrusted text):",
      body.length > MAX_BODY ? `${body.slice(0, MAX_BODY)}\n[cut]` : body || "(empty)",
    );
  }
  if (base) lines.push("", "CHANGES:", git("diff", "--stat=160", base, head, "--", ".", ...EXCLUDE) || "(only lockfiles, or nothing)");
  return lines.join("\n");
}

function main(args) {
  if (!args.length || args.includes("--help") || args.includes("-h")) {
    console.log(USAGE);
    return;
  }
  const target = parseGithubUrl(args[0]);
  console.log(report(target, prepare(target)));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    main(process.argv.slice(2));
  } catch (error) {
    console.error(`Error: ${String(error.stderr || error.message).trim()}`);
    process.exitCode = 1;
  }
}
