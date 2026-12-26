import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { exportsOf, refreshMemory, writeCatalog, writeCommand } from "../scripts/project.mjs";

let root;
const put = (file, text) => {
  fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
  fs.writeFileSync(path.join(root, file), text);
};
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), "project-"));
  execFileSync("git", ["init", "-q"], { cwd: root });
});
afterEach(() => fs.rmSync(root, { recursive: true, force: true }));

describe("writeCommand", () => {
  it("creates a skill reachable from .claude/skills", () => {
    writeCommand(root, "todo", 'A "quoted": list');
    const text = read(".claude/skills/todo/SKILL.md");
    expect(text).toContain("name: todo\n");
    expect(text).toContain('A \\"quoted\\": list');
    expect(text).toContain("`projects/todo` as the app folder");
  });

  it("keeps the description when re-run without one", () => {
    writeCommand(root, "todo", "First");
    writeCommand(root, "todo");
    expect(read(".claude/skills/todo/SKILL.md")).toContain("First");
  });

  it("refuses to replace a skill it did not generate", () => {
    put(".agents/skills/build-ticket/SKILL.md", "mine");
    expect(() => writeCommand(root, "build-ticket")).toThrow("another skill");
    expect(read(".agents/skills/build-ticket/SKILL.md")).toBe("mine");
  });

  it.each(["../x", "My App", "", undefined, "review"])("rejects the name %s", (name) => {
    expect(() => writeCommand(root, name)).toThrow();
  });
});

describe("writeCatalog", () => {
  it("lists files and exports, and leaves out ignored, secret and spec files", () => {
    put(".gitignore", "data/\n");
    put("projects/todo/lib/tasks.ts", "export const MAX = 1;\nexport async function addTask() {}\n");
    for (const file of ["data/app.db", ".env", ".env.local", "openspec/config.yaml", "package-lock.json"]) put(`projects/todo/${file}`, "x");
    writeCatalog(root, "todo");
    const text = read("projects/todo/CATALOG.md");
    expect(text).toContain("### lib\n- `tasks.ts` (3 lines): MAX, addTask");
    expect(text).not.toMatch(/app\.db|\.env|config\.yaml|package-lock/);
  });

  it("drops deleted files, keeps notes and is stable", () => {
    put("projects/todo/a.ts", "export const a = 1;");
    put("projects/todo/b.ts", "export const b = 1;");
    writeCatalog(root, "todo");
    fs.appendFileSync(path.join(root, "projects/todo/CATALOG.md"), "- Dates are UTC.\n");
    fs.rmSync(path.join(root, "projects/todo/b.ts"));
    writeCatalog(root, "todo");
    const text = read("projects/todo/CATALOG.md");
    expect(text).toContain("- Dates are UTC.");
    expect(text).not.toContain("b.ts");
    writeCatalog(root, "todo");
    expect(read("projects/todo/CATALOG.md")).toBe(text);
  });

  it("fails for an unknown project", () => {
    expect(() => writeCatalog(root, "nope")).toThrow("does not exist");
  });
});

describe("refreshMemory", () => {
  it("ignores secrets before indexing and rebuilds an older index once", () => {
    put("projects/todo/.cbmignore", "fixtures/");
    const calls = [];
    const call = (tool) => {
      calls.push(tool);
      expect(read("projects/todo/.cbmignore")).toBe("fixtures/\n.env\n.env.*\n*.pem\n");
      return { project: "p" };
    };
    expect(refreshMemory(root, "todo", call)).toBe("p");
    expect(calls).toEqual(["index_repository", "delete_project", "index_repository"]);
    calls.length = 0;
    refreshMemory(root, "todo", call);
    expect(calls).toEqual(["index_repository"]);
  });
});

it("exportsOf reads declarations, lists and defaults", () => {
  expect(exportsOf("export default function Page() {}\nexport { a, b as c };\nexport type T = 1;\nconst hidden = 1;")).toEqual(["Page", "T", "a", "c", "default"]);
});
