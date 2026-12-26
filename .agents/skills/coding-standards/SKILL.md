---
name: coding-standards
description: Stack conventions, structure and test commands for apps in projects/. Use when writing, testing or reviewing app code.
---

# Coding standards

Read only the files that match the work, from `.agents/skills/coding-standards/`:

| Work | File |
|---|---|
| Route handlers, business rules, storage | `backend.md` |
| Pages, components, styling | `frontend.md` |
| Any input, database or secret change; every review | `security.md` |

Test technique is in the `vitest-testing` skill. If the ticket's spec disagrees with these files, the spec wins.

If the project has `prd/03-architecture.md`, its stack, layout and commands replace the Stack, Scripts and Layout defaults below, and the stack-specific parts of `backend.md` and `frontend.md`.

## Always

- **Stack**: Next.js 16 (App Router), React 19, strict TypeScript, Vitest, Bun as package manager and script runner (commit `bun.lock`; no `package-lock.json`). If a dependency's install script is blocked, allow only that package with `bun pm trust <package>`. Next.js 16 differs from older versions: check the relevant guide in the project's `node_modules/next/dist/docs/` before using an API.
- **Scripts**: `package.json` defines `typecheck`, `lint`, `test`, `build`, `start` and `test:smoke`. The app serves on port 8080 by default. The app README has one command to install and start, and one to run the tests.
- **Layout**: `app/` routes and pages, `components/` UI, `lib/` logic and storage, `tests/` tests.
- **TypeScript**: no `any`, `@ts-ignore` or unchecked casts. Treat outside data as `unknown` until validated. Define each shared type once.
- **Naming**: `kebab-case` files, `PascalCase` components and types, `camelCase` functions and variables. Names say what a thing is, without abbreviations.
- **Functions**: small, with one job and early returns. Reuse an existing helper before adding one. Comment only to explain why.
- **Tests**: named `<KEY> AC<n>: <behaviour>` and isolated from real data. Never weaken or delete an existing test to make it pass.
- **Dependencies**: prefer the platform and installed packages. Add one only when the spec needs it, well known and maintained.
- **Finish clean**: Prettier formatted, no dead code, debug output or unused dependencies.
