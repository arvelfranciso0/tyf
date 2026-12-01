# Web app rules (`apps/web`)

These rules add to the root `CLAUDE.md` for anything in `apps/web`.

@AGENTS.md

## Routes vs modules

A page is always two kinds of file:

| File | Location | Contains |
|---|---|---|
| Route | `src/app/**/page.tsx` (also `layout.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`) | Only the route's job (see below) |
| Module components | `src/modules/<feature>/components/*.tsx` | All UI: markup, Tailwind classes, text, state, event handlers |

A `page.tsx` may contain only:
1. `metadata` or `generateMetadata` (title, description, Open Graph).
2. Data loading: `await params` / `searchParams`, calls to the module's `api.ts`, `notFound()`, `redirect()`.
3. Assembling module components imported from `@/modules/<feature>` (the module's `index.ts`), passing them
   data as props.

Not allowed in `page.tsx`: Tailwind classes beyond a single wrapper element, hard-coded copy, `useState`/
`useEffect`/event handlers, `"use client"`, or `fetch` calls. Move these into a module component.
Layouts follow the same rule: shared headers, footers and sidebars are module components.

Example:

```tsx
// src/app/events/[slug]/page.tsx
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EventDetail, getEvent } from "@/modules/events";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const event = await getEvent((await params).slug);
  return event ? { title: event.title, description: event.summary } : {};
}

export default async function Page({ params }: Props) {
  const event = await getEvent((await params).slug);
  if (!event) notFound();
  return <EventDetail event={event} />;
}
```

## Module layout

```
src/modules/<feature>/
  components/<name>.tsx       one component per file, kebab-case file, PascalCase export
  components/<name>.test.tsx  unit test beside the component
  api.ts                      REST calls via `@/lib/api-client`; nothing else talks to the API
  content.ts                  fixed copy and constants for the feature (optional)
  index.ts                    the only file other code imports from
```

- Import other modules only through `@/modules/<other>` (their `index.ts`), never `.../components/...`.
- Shared presentational pieces (button, card, input) go in `src/components/ui/`, not in a feature module.
- Route groups for layout only, URL unchanged: `src/app/(public)/...` for the public site and
  `src/app/admin/...` for the admin area.

## Components
- Server Components by default. Add `"use client"` only to the smallest component that needs state,
  effects or browser APIs, inside the module.
- Use the Tailwind theme tokens from `src/app/globals.css` (`text-ink`, `bg-sunk`, `text-accent`,
  `font-display`) instead of raw hex colours.
- Links: `next/link`. Images: `next/image`.
- Accessible by default: one `h1` per page, labelled form fields, buttons and links at least 44px tall,
  visible focus, works at phone width.
