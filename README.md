# Toledo Youth Fusion (TYF) Website

Website for Toledo Youth Fusion, a youth movement for Jesus Christ in Toledo City, Cebu, Philippines.

- **Public site:** home, about, events, stories and photos (blog), support us, contact
- **Event registration:** online registration with QR tickets, plus walk-in registration at the door
- **Admin:** events, registrations and check-in, blog posts with photos, finance, messages

The full product plan is in [docs/plan.md](docs/plan.md). Feature specs go in [docs/specs/](docs/specs/).

## Tech stack

| Part | Technology |
|---|---|
| Monorepo | pnpm workspaces + Turborepo |
| Web (`apps/web`) | Next.js 16, React 19, Tailwind CSS 4 |
| API (`apps/api`) | Express 5 REST API, Prisma 7, PostgreSQL |
| Shared (`packages/shared`) | Zod 4 schemas, types, constants and helpers used by both apps |
| Tests | Vitest, Supertest, Testing Library, Playwright |
| Lint and format | Biome |
| Hosting | Railway (Docker), Railway Storage Bucket for files |

## Requirements

- Node.js 22 or newer
- pnpm 11 (`corepack enable` installs the right version)
- Docker Desktop (runs the database, API and website)

## Running the system

Everything runs in Docker with live reload: the database, the API and the website. When you save a
file, Docker copies it into the running container and the app reloads within a few seconds.

### First-time setup

Do this once after cloning.

1. **Start Docker Desktop**, and wait until it shows "Engine running".
2. **Install dependencies on your computer.** These are used by your editor, the git hooks, database
   migrations and tests.
   ```bash
   pnpm install
   ```
3. **Create your environment file.** The defaults work for local development.
   ```bash
   cp .env.example .env
   ```
4. **Start the system.** The first run builds the development image, which takes a few minutes.
   ```bash
   pnpm dev
   ```
   Wait until you see `Watch enabled`, `API listening` and `Ready`. The API applies any database
   migrations automatically when it starts.
5. **Add the starting data.** Run this once, in a second terminal, while `pnpm dev` is running.
   ```bash
   pnpm --filter api db:seed
   ```
6. **Open the system:**

   | What | URL |
   |---|---|
   | Website | http://localhost:3000 |
   | API health check | http://localhost:4000/api/health |
   | API docs (Swagger) | http://localhost:4000/api/docs |
   | Database (from your computer) | `localhost:5432`, user `tyf`, password `tyf`, database `tyf` |

### Every day

```bash
pnpm dev          # start everything with live reload
```

Press `Ctrl+C` to stop. Other useful commands:

```bash
pnpm dev:logs     # show API and website logs (if you started in the background)
pnpm dev:down     # stop and remove the containers (your data is kept)
```

### What happens when you change files

| You change | What happens |
|---|---|
| `apps/api/src/**` | The API reloads |
| `apps/web/src/**` or `apps/web/public/**` | The page refreshes |
| `packages/shared/src/**` | Both the API and website reload |
| `apps/api/prisma/**` | The API restarts and regenerates the Prisma client |
| `apps/web/next.config.ts` | The website restarts |
| `pnpm-lock.yaml` (new packages) | The image rebuilds automatically |

### Changing the database

1. Edit `apps/api/prisma/schema.prisma`.
2. Create and apply a migration (with `pnpm dev` running):
   ```bash
   pnpm db:migrate --name describe_the_change
   ```
   The migration file is saved in `apps/api/prisma/migrations/`. Commit it with your code.

### After pulling new changes

```bash
pnpm install      # update packages on your computer
pnpm dev          # rebuilds the image if packages changed; the API applies new migrations
```

### Running the checks

```bash
pnpm check        # lint + type-check
pnpm test         # unit and API tests
pnpm test:e2e     # browser tests (uses the running website)
```

The first time you run browser tests, install the browser with
`pnpm --filter web exec playwright install chromium`.

### Checking the production build

Before a release, you can run the same images Railway deploys. These have no live reload, and they
use a separate database from development.

```bash
pnpm dev:down             # free ports 3000 and 4000 first
pnpm docker:prod          # build and run the production images
pnpm docker:prod:down     # stop them
```

### Troubleshooting

| Problem | Fix |
|---|---|
| `failed to connect to the docker API` | Docker Desktop isn't running. Start it and wait for "Engine running". |
| Port 3000, 4000 or 5432 already in use | Stop other copies: `pnpm dev:down` and `pnpm docker:prod:down`, and close other terminals running the apps |
| A saved change doesn't show up | Check the `pnpm dev` terminal says `Syncing service`. If not, stop with `Ctrl+C` and run `pnpm dev` again. |
| Strange errors after a big pull | `pnpm dev:down`, then `docker compose build --no-cache`, then `pnpm dev` |
| Start again with an empty database | `docker compose down -v` (deletes all local data), then `pnpm dev` and seed again |
| `npx` can't find a module (Git Bash on Windows) | Use `pnpm exec <tool>` instead |

## API documentation

Interactive API docs are served by the API at **http://localhost:4000/api/docs** (Swagger UI). The raw
OpenAPI 3.1 document is at http://localhost:4000/api/docs/openapi.json, ready to import into Postman or
Insomnia.

- Request body schemas are generated from the same Zod schemas the API uses to validate requests,
  so the docs always match the real rules.
- Each feature module describes its endpoints in `modules/<feature>/<feature>.docs.ts`, and
  `src/docs/openapi.ts` combines them. A test checks the document is valid OpenAPI.
- The docs are on by default in development and off in production. Set `API_DOCS=true` or
  `API_DOCS=false` to override.

## Commands

Run these from the repository root.

| Command | What it does |
|---|---|
| `pnpm dev` | Starts database, API and website in Docker with live reload |
| `pnpm dev:logs` / `pnpm dev:down` | Shows logs / stops and removes the development containers |
| `pnpm build` | Builds everything (shared package first) |
| `pnpm check` | Lint (Biome) and type-check all packages |
| `pnpm test` | Unit and API tests |
| `pnpm test:e2e` | Playwright browser tests (desktop and phone) |
| `pnpm format` | Formats and fixes lint issues |
| `pnpm db:migrate --name <name>` | Creates and applies a migration after a schema change |
| `pnpm db:studio` | Opens Prisma Studio to browse the database |
| `pnpm docker:prod` / `pnpm docker:prod:down` | Runs / stops the production images locally |

To run a command in one package: `pnpm --filter api test`.

## Project structure

The code is organised by feature module. Each feature has its own folder in each app.

```
apps/
  api/
    prisma/                 schema, migrations, seed
    src/
      app.ts                creates the Express app
      routes.ts             mounts feature modules under /api/v1
      config/  lib/  middleware/
      modules/<feature>/
        <feature>.routes.ts       URLs and middleware
        <feature>.controller.ts   request and response handling
        <feature>.service.ts      business logic and database access
        <feature>.test.ts         tests
  web/
    src/
      app/                  Next.js routes (thin; they import from modules)
      modules/<feature>/
        components/         feature components and their tests
        api.ts              calls to the REST API
        index.ts            what the module exposes to the rest of the app
      components/ui/        shared UI pieces
      lib/                  shared helpers
    e2e/                    Playwright tests
packages/
  shared/src/
    common/                 constants, formatting, field helpers, API error type
    <feature>/              Zod schemas and their tests
docs/
  plan.md                   product plan
  specs/                    feature specs written by the planner agent
```

Code conventions (folder rules, API error format, comments, domain rules such as "only the name is
required to register") are in [CLAUDE.md](CLAUDE.md).

## Environment variables

Copy `.env.example` to `.env`. Never commit `.env`.

| Variable | Used by | Purpose |
|---|---|---|
| `DATABASE_URL` | API | Postgres connection |
| `SESSION_SECRET` | API | Signs login sessions (long random string) |
| `WEB_ORIGIN` | API | Website URL allowed by CORS |
| `REVALIDATE_SECRET` | API, web | Lets the API refresh cached pages |
| `API_DOCS` | API | `true`/`false` to show Swagger at `/api/docs` (default: on except in production) |
| `API_URL` | Web (server) | API address used by Next.js on the server |
| `NEXT_PUBLIC_API_URL` | Web (browser) | API address used by the browser; fixed at build time |
| `BUCKET_*` | API | Railway Storage Bucket credentials |
| `RESEND_API_KEY` | API | Sending ticket emails |

## Building features with Claude Code

This repository includes Claude Code agents that take a feature from spec to tested code.

| Agent | Role |
|---|---|
| `planner` | Writes a spec in `docs/specs/` with acceptance criteria |
| `coder` | Implements the approved spec using the module structure |
| `tester` | Writes one test per acceptance criterion and runs them |
| `reviewer` | Reviews the changes for bugs, security, structure and comments (read-only) |

### Design prototype

The clickable prototype is the design reference: it shows how every screen looks and how the system
behaves. It lives on claude.ai: https://claude.ai/artifact/RRTJdvjiAhvCXtsPQgwkLU

Your local copy is saved in `docs/prototype/`. That folder is git-ignored because the prototype embeds
the TYF logo, so never commit it or send it through GitHub. Change the design on claude.ai, then pull
it again. Changes always go from the prototype to the code, never the other way.

### Steps to build a feature

1. **Check the prototype.** Pull the latest version and see what changed:
   ```
   /prototype
   ```
   To understand one screen or flow before building it, name it:
   ```
   /prototype walk-in check-in
   ```
   This explains the fields, buttons and messages for that screen, and lists anything the plan or
   code doesn't cover yet. It never changes code.
2. **Build the feature.** Describe it in one line:
   ```
   /feature Public events list and event detail pages, with admin create/edit/publish
   ```
   This pulls the prototype again, then writes a spec in `docs/specs/`.
3. **Approve the spec.** The workflow stops so you can read the acceptance criteria and ask for
   changes. Nothing is coded until you approve.
4. **Let it code, test and review.** The agents build the feature, write and run the tests, and review
   the changes, fixing problems in a few rounds.
5. **Check the result.** Read the report, try the feature with `pnpm dev`, and commit on your
   `feature/<name>` branch. The workflow never commits or pushes.
6. **Open a pull request** (see Contributing below).

Hooks in `.claude/settings.json` lint each edited file and run lint and type-check before an agent
finishes.

**Access to the prototype:** `/prototype` and `/feature` read it with your own Claude account. If the
artifact isn't shared with you, or you only receive a summary of it, the command tells you. Ask the
owner to share it, or to send you the full `prototype.html` directly.

## Contributing

Work is planned on the **TYF Project Tracker** board on GitHub. See
[docs/project-board.md](docs/project-board.md) for the columns, how to move a card, and how a card
becomes a branch, a pull request and finally Done.

`main` is protected. All changes go through a pull request that passes CI.

```bash
git switch -c feature/<short-name>     # never work directly on main
# ...make changes...
pnpm check && pnpm test
git push -u origin feature/<short-name>
# open a pull request on GitHub, get a review, then squash-merge
```

| Safeguard | Where | What it does |
|---|---|---|
| Pre-commit hook | Your machine | Lints and checks formatting of staged files |
| Pre-push hook | Your machine | Blocks pushing to or deleting `main` |
| CI (`.github/workflows/ci.yml`) | GitHub | Runs lint, type-check, tests and build (`check`), then Playwright (`e2e`) on every PR |
| Ruleset (`.github/rulesets/protect-main.json`) | GitHub | Blocks direct pushes, force pushes and deletion of `main`; requires a PR with 1 approval and passing `check` and `e2e` |

Local hooks install automatically with `pnpm install`. They can be skipped with `--no-verify`, so the
GitHub ruleset is the real protection.

Open the repo in VS Code and install the recommended extensions when prompted. Files are formatted and
lint-fixed with Biome on save, using the shared settings in `.vscode/`.

## Deployment

The site runs on Railway as four parts: **web**, **api**, **PostgreSQL** and a **Storage Bucket**.

1. Create a Railway project and add PostgreSQL and a Storage Bucket.
2. Add two services from this repository, keeping the root directory at the repository root. Point
   each at its config file: `apps/api/railway.toml` and `apps/web/railway.toml`.
3. Set the environment variables above on each service. The API's `DATABASE_URL` can reference the
   database: `${{Postgres.DATABASE_URL}}`.
4. Add domains: `toledoyouthfusion.org` for web and `api.toledoyouthfusion.org` for the API.

The API runs database migrations before each deploy and exposes `/api/health` for Railway's health check.
Each service redeploys only when its own files or the shared package change.

## Notes

- Money is stored as whole centavos and shown in pesos.
- The TYF logo and other brand assets are not stored in this repository. They live in the storage bucket.
