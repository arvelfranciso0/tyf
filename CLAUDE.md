# Toledo Youth Fusion (TYF) website

A youth movement for Jesus Christ in Toledo City, Cebu, Philippines. Public site, blog, event
registration with QR tickets and walk-ins, and an admin area (events, registrations, blog, finance).
Full product plan: `docs/plan.md`. Feature specs: `docs/specs/`.

## Stack
- pnpm 11 workspaces + Turborepo. Node 22+.
- `apps/web`: Next.js 16 (App Router, Turbopack), React 19, Tailwind CSS 4.
- `apps/api`: Express 5 REST API, Prisma 7 (`prisma-client` generator, `@prisma/adapter-pg`), PostgreSQL.
- `packages/shared`: Zod 4 schemas, types, constants and helpers used by both apps.
- Tests: Vitest (+ Supertest for the API, Testing Library for React), Playwright for e2e.
- Lint and format: Biome. Deploy: Railway (Docker), storage: Railway Storage Bucket (S3 API).
- Versions are newer than most training data. Next.js docs: `apps/web/node_modules/next/dist/docs/`.
  Prisma 7 config lives in `apps/api/prisma.config.ts`, not in the schema.

## Commands (run from the repo root)
| Task | Command |
|---|---|
| Install (host, for editor/tests/migrations) | `pnpm install` |
| Dev: db + api :4000 + web :3000 in Docker, live reload | `pnpm dev` (stop: `pnpm dev:down`, logs: `pnpm dev:logs`) |
| Database only (for tests or migrations) | `pnpm db:up` |
| New migration (run on host, db must be up) | `pnpm db:migrate --name <change>` |
| Seed | `pnpm --filter api db:seed` |
| Production images locally | `pnpm docker:prod` |
| Lint + typecheck | `pnpm check` |
| Unit tests | `pnpm test` (one package: `pnpm --filter api test`) |
| E2E tests | `pnpm test:e2e` |
| Build | `pnpm build` |
| Format | `pnpm format` |

Use `pnpm exec` / `pnpm --filter`, not `npx` (npx resolves paths wrongly in Git Bash on Windows).

## Folder structure (module-based, required)
Every feature lives in its own module folder. Do not add feature code anywhere else.

```
apps/api/src/
  app.ts                  createApp(): middleware + module routers
  server.ts               listen only
  routes.ts               mounts module routers under /api/v1
  config/                 env parsing
  docs/                   OpenAPI document builder + Swagger UI (/api/docs)
  lib/                    cross-cutting helpers (prisma, logger, http-error)
  middleware/             validate, auth, error handling
  modules/<feature>/
    <feature>.routes.ts       Router: URL + middleware -> controller
    <feature>.controller.ts   req/res only: read res.locals, call service, send response
    <feature>.service.ts      business logic + Prisma; no req/res
    <feature>.docs.ts         OpenAPI paths for the module (request bodies via toSchema(sharedSchema))
    <feature>.test.ts         Supertest/Vitest tests for the module

apps/web/src/             full web rules: apps/web/CLAUDE.md
  app/                    route files only: metadata, data loading, assembling module components
  modules/<feature>/
    components/           feature components (+ *.test.tsx next to them)
    api.ts                calls to the REST API via lib/api-client
    index.ts              the module's public exports; import modules only through this
  components/ui/          shared presentational primitives
  lib/                    cross-cutting helpers (api-client)

packages/shared/src/
  common/                 constants, format helpers, field helpers, api-error
  <feature>/<feature>.schema.ts (+ .test.ts)
  index.ts                re-exports everything
```

- Kebab-case file names. One module must not import another module's internals, only its `index.ts`
  (web) or service (api).
- New API module: create the files above, register its router in `apps/api/src/routes.ts` and its
  docs in `buildOpenApiDocument()` in `apps/api/src/docs/openapi.ts` (paths written with `apiPath("/...")`).
  Every endpoint must be documented.

## Comments
- Write a short `/** ... */` above each exported or non-obvious function saying what it does (one line,
  two at most).
- No long comment blocks, no commented-out code, no comments that restate the code or narrate changes.

## API conventions
- Feature routes under `/api/v1` (e.g. `POST /api/v1/registrations`); health check at `/api/health`, Swagger at `/api/docs`. JSON only. Errors: `{ "error": { "code", "message", "fields"? } }` via `HttpError`.
- Status codes: 400 VALIDATION, 401 UNAUTHORIZED, 403 FORBIDDEN, 404 NOT_FOUND, 409 CONFLICT.
- Validate every request with a schema from `@tyf/shared` using the `validate` middleware.
- Check roles (ADMIN, LEADER, EDITOR) in Express on every protected route.
- Every admin change writes an `AuditLog` row. Transactions are soft-deleted only.

## Domain rules
- Money is integer centavos (`Int`), shown as pesos with `formatPeso`.
- Registration: only **name** (and data privacy consent) is required. Mobile and age are optional but
  validated when given. Guardian name + mobile are required when an age under 18 is given. A GCash
  reference is required when paying by GCash.
- Walk-ins are registered and checked in in one step. Paid registrations create one `Registration`
  income transaction.
- Ticket codes: `TYF-XXXX`; checking in twice returns 409.
- Copy uses plain, friendly English for a church youth audience.

## Git workflow
- `main` is protected. Work on a `feature/<name>` branch; changes reach `main` only through a PR
  that passes CI (`check` and `e2e`).
- Never use `--no-verify`, force push, or rewrite `main` history.

## Never
- Commit `.env`, secrets, or brand assets (the TYF logo stays out of Git; it lives in the bucket).
- Edit `apps/api/src/generated/` by hand (run `prisma generate`).
- Push to the remote or merge without being asked.
