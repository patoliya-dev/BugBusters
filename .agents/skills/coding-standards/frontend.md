# Frontend

Build UI only when the ticket asks for it.

Read just the file for your role, from the repo root:

| Role | Read | Do |
|---|---|---|
| Developer | `prd/07-design.md` in the project, if it exists; `.agents/skills/frontend-design/SKILL.md`; for motion or interaction details, the relevant part of `.agents/skills/emil-design-eng/SKILL.md` | Follow the project's look and existing components |
| Reviewer | `.agents/skills/web-design-guidelines/references/command.md` | Check the changed UI files. Broken accessibility (keyboard, focus, labels, contrast) or a layout broken on mobile is a BLOCKER; taste is a NOTE |

The spec and `07-design.md` override these skills. Never add features or change specified text for looks.

## Components

- Server Components by default. Add `"use client"` only for state, effects or browser events, on the smallest component that needs it.
- Use shadcn/ui on Base UI (`components/ui/`) before writing a control. Find items with the `shadcn` MCP server.
- One component per file. Move logic shared by components into a hook in `hooks/` or a function in `lib/`.
- Use the item's id as a list key, never the index.

## State and data

- Compute values from props and state while rendering, not in an effect.
- Server Components call `lib/services` directly. Client Components call the API.
- Handle loading, empty, error and success for every data view. Show the API's error message next to the field or action that caused it, and keep what the user typed.
- Disable a submit button while its request runs. Refresh the affected data after a change.
- Keep search, filters, sort and page in the URL so views can be shared and reloaded.

## Styling

- Tailwind CSS 4 with the theme tokens from `app/globals.css`. No hard-coded colours or inline styles.
- Merge class names with the project's `cn` helper, and define variants with `class-variance-authority`.
- Design for mobile first and check light and dark themes.

## Accessibility

- Use semantic HTML: `button` for actions, `a` for navigation, a `label` for every input.
- Everything works by keyboard with visible focus. Icon-only buttons have an accessible name.
- Never show meaning by colour alone. Text contrast is at least 4.5:1.
- Link errors to their input with `aria-describedby`.

## Performance

- Use `next/image` and `next/font`. Load heavy client code only when it is needed.
- Avoid hydration mismatches: no `Date.now()`, random values or locale formatting that differs between server and browser during render.
