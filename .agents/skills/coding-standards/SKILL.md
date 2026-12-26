---
name: coding-standards
description: Stack conventions, structure and test commands for apps in projects/. Use when writing, testing or reviewing app code.
---

# Coding standards

If the project has `prd/03-architecture.md`, its stack, layout and commands replace the Stack, Scripts and Structure defaults below.

- **Stack**: Next.js 16 (App Router), React 19, strict TypeScript, Vitest, Bun as package manager and script runner (commit `bun.lock`; no `package-lock.json`, `npm` or `npx`). Run tests with `bun run test`: `bun test` starts Bun's own runner instead of Vitest. If a dependency's install script is blocked, allow only that package with `bun pm trust <package>`. Next.js 16 differs from older versions: check the relevant guide in the project's `node_modules/next/dist/docs/` before using an API.
- **Scripts**: `package.json` defines `typecheck`, `lint`, `test`, `build`, `start` and `test:smoke`. The app serves on port 8080 by default. The README has one command to install and start, and one to run the tests.
- **Structure**: route handlers only parse input and format responses. Validation, business rules and storage live in separate modules under `lib/`.
- **API**: status codes, messages and response shapes match the spec exactly. Validate all input at the boundary; never expose stack traces.
- **Data**: storage needs no separate server and survives restarts. Use parameterised queries. Data files are gitignored.
- **Tests**: named after the ticket and criterion (`<KEY> AC<n>: <behaviour>`), isolated from real data. Never weaken or delete an existing test to make it pass.
- **Style**: follow neighbouring code and Prettier. No dead code, unused dependencies or secrets.

## UI work

Only when the change adds or alters something the user sees. Read just the file for your role, from the repo root:

| Role | Read | Do |
|---|---|---|
| Developer | `prd/07-design.md` in the project, if it exists; `.agents/skills/frontend-design/SKILL.md`; for motion or interaction details, the relevant part of `.agents/skills/emil-design-eng/SKILL.md` | Use the project's theme variables and existing components; no one-off colours or fonts. Design the empty, loading and error states too. |
| Reviewer | `.agents/skills/web-design-guidelines/references/command.md` | Check the changed UI files. Broken accessibility (keyboard, focus, labels, contrast) or a layout broken on mobile is a BLOCKER; taste is a NOTE. |

The spec and `07-design.md` override these skills. Never add features or change specified text for looks.
