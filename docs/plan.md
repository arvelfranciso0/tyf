# Project Plan: Toledo Youth Fusion (TYF) Website

## 1. Overview
Toledo Youth Fusion is a youth movement for Jesus Christ in Toledo City, Cebu, Philippines.
The website has three parts:

- **Public site:** Home, About, Events, Stories and photos (blog), Support us, Contact
- **Event registration:** online registration with QR tickets, plus walk-in registration at the door
- **Admin:** events, registrations and check-in, blog posts with photos, finance, messages

**Mission:** We, the young people of Toledo City unites to pursue a generation that will follow
Christ and bring impact in the city and beyond.

**Vision:** To transform a generation inside out by encountering the love of Christ that leads to
a relationship with Him.

**Facebook:** https://www.facebook.com/Toledo-Youth-Fusion-1105772126218574/

**Prototype (design reference):** https://claude.ai/artifact/RRTJdvjiAhvCXtsPQgwkLU shows how every screen looks and how the
system behaves. `/feature` pulls the latest version to `docs/prototype/prototype.html` (git-ignored,
because it embeds the logo).

## 2. Goals
- Public pages and events that rank well in Google (SEO)
- Fast on phones and mobile data
- Easy for volunteers to run (no server maintenance)
- Low cost: about ₱300–600 per month on Railway
- Respect the Data Privacy Act of 2012

## 3. Architecture
Next.js frontend and an Express REST API in one monorepo, deployed on Railway.

```
Browser ──► Next.js (web)  ── REST / JSON ──►  Express (api)  ──► PostgreSQL (Railway)
            toledoyouthfusion.org              api.toledoyouthfusion.org
            • public pages, blog (SEO)         • validation, auth, roles  ──► Railway Storage Bucket
            • admin UI                          • registration, QR, check-in ──► Resend (email)
                                                • finance, uploads           ──► PayMongo / Semaphore (later)
```

- **Public pages:** Next.js fetches from the API on the server, so Google gets complete HTML.
  Pages are cached and rebuilt on demand.
- **Admin and forms:** the browser calls the API directly, with the login cookie.
- **Keeping pages fresh:** when an admin changes an event or post, Express calls
  `POST /api/revalidate` on Next.js (with a secret), which runs `revalidateTag()`.

## 4. Tech Stack

### Frontend (`apps/web`)
| Part | Choice |
|---|---|
| Framework | Next.js (App Router), TypeScript |
| Styling | Tailwind CSS + shadcn/ui |
| Forms | React Hook Form + Zod (shared schemas) |
| Admin data fetching | TanStack Query |
| Blog editor | TipTap |
| Images | `next/image` (resizing and WebP from the storage bucket) |
| QR scanning at the door | html5-qrcode (phone camera in the browser) |
| Spam protection | Cloudflare Turnstile |

### Backend (`apps/api`)
| Part | Choice |
|---|---|
| Runtime and framework | Node.js + Express, TypeScript |
| Database | PostgreSQL (Railway) |
| Database access | Prisma (or Drizzle) |
| Validation | Zod (shared schemas) |
| Login | express-session with a Postgres session store, HTTP-only secure cookie on `.toledoyouthfusion.org` |
| Passwords | argon2 |
| QR tickets | `qrcode` |
| File storage | Railway Storage Bucket via `@aws-sdk/client-s3` and presigned URLs |
| Email | Resend |
| Security | helmet, cors (website origin only, credentials on), express-rate-limit |
| Logging | pino |

### Shared (`packages/shared`)
- Zod schemas and TypeScript types used by both apps (registration, walk-in, event, post,
  transaction)
- Constants: categories, statuses, roles
- Helpers: peso and date formatting, slugify
- **Never** database code, secrets, React components or Node-only or browser-only code

## 5. Monorepo Structure
```
tyf/
  apps/
    web/                 Next.js
      Dockerfile
      railway.toml
    api/                 Express
      src/routes  src/controllers  src/services  src/middleware  src/schemas
      prisma/schema.prisma
      Dockerfile
      railway.toml
  packages/
    shared/              Zod schemas, types, constants
    config/              shared tsconfig, eslint, prettier
  .claude/
    skills/              ui-ux-pro-max, ui-styling, design-system (MIT licence)
  CLAUDE.md              project rules for Claude sessions
  docker-compose.yml
  pnpm-workspace.yaml    workspaces + version catalog
  turbo.json
  package.json
```

- **pnpm workspaces:** apps depend on `"@tyf/shared": "workspace:*"`.
- **pnpm catalog:** shared library versions (zod, typescript, date-fns) are set in one place.
- **Turborepo:** `turbo dev` runs both apps, and `turbo build` builds `shared` first, then
  `web` and `api`, with caching.
- **Next.js config:** `transpilePackages: ["@tyf/shared"]`, `output: "standalone"`,
  `outputFileTracingRoot` set to the repo root.

## 6. Data Model
| Table | Key fields |
|---|---|
| users | id, name, email, password_hash, role (ADMIN, LEADER, EDITOR) |
| events | id, slug, title, description, starts_at, ends_at?, location, fee_cents, requires_registration (default true), status (DRAFT, PUBLISHED), cover_id? |
| links | id, kind (PODCAST, LIVESTREAM, VIDEO, FACEBOOK, OTHER), label, url, sort_order, event_id?, post_id? |
| registrations | id, code (TYF-XXXX), event_id, source (ONLINE, WALK_IN), name, mobile?, email?, age?, church?, guardian_name?, guardian_mobile?, first_time, payment (GCASH, VENUE, CASH, WAIVED, FREE), gcash_ref?, status (PENDING, PAID, CONFIRMED), checked_in_at?, consent_at |
| posts | id, slug, title, excerpt, body (JSON), event_id?, status, published_at, author_id |
| media | id, kind (POST_PHOTO, COVER, RECEIPT, LOGO), bucket_key, width, height, caption, post_id?, transaction_id?, sort_order, uploaded_by |
| transactions | id, date, type (INCOME, EXPENSE), category, amount_cents, event_id?, registration_id?, batch_id?, description, deleted_at |
| categories | id, name, type |
| messages | id, name, email, topic, message, read_at |
| audit_log | id, user_id, action, entity, entity_id, before, after, created_at |

Rules:
- **Money:** stored as integer centavos, never floats.
- **Transactions:** soft-deleted only.
- **Audit log:** every admin change writes an `audit_log` row.
- **Registration:** only **name** is required. Mobile and age are optional, but checked if
  given. Guardian details are required when an age under 18 is entered. A GCash reference is
  required when paying by GCash. Data privacy consent is required.
- **Registration is per event:** when `requires_registration` is false (podcasts, worship
  nights, open fellowships), the API rejects registrations and the event page shows only
  "Add to calendar" with "No registration needed. Just come!"
- **Links:** each link belongs to exactly one event or one post (enforced by a database check
  constraint). Only `http(s)://` URLs are accepted. If the label is empty, a default is used
  ("Listen to the podcast", "Watch the livestream"...).
- **Batch transactions:** rows saved together share the same event, date, type and `batch_id`.
  Empty rows are ignored. Every filled row needs a description and an amount greater than 0.
- **Full Prisma schema:** the `schema.prisma` drafted on 2026-12-01 adds `Link`,
  `Event.requiresRegistration` and `Transaction.batchId`.

## 7. REST API (`/v1`)
| Area | Endpoints | Access |
|---|---|---|
| Events | `GET /events`, `GET /events/:slug` (includes `links`, `requiresRegistration`) | Public |
| | `GET /events/:slug/calendar.ics` (Apple Calendar, Outlook) | Public |
| | `POST /events`, `PATCH /events/:id`, `DELETE /events/:id` (body includes `links[]`) | Admin |
| Registration | `POST /registrations` → `{ code, qr }` (`409` if the event doesn't take registrations), `GET /tickets/:code` | Public |
| Door | `POST /checkin` `{ code }`, `POST /registrations/walk-in`, `PATCH /registrations/:id/paid`, `GET /registrations?eventId=&q=` | Leader, admin |
| Blog | `GET /posts`, `GET /posts/:slug` | Public |
| | `POST /posts`, `PATCH /posts/:id` (body includes `links[]`) | Editor, admin |
| Uploads | `POST /uploads/sign` → presigned PUT URL, `GET /media/:key` (public photos, cached) | Editor, admin (sign) |
| Finance | `GET /transactions`, `POST /transactions`, `POST /transactions/batch` `{ type, eventId, date, rows: [{ description, category, amount }] }` (saved in one database transaction), `GET /reports/summary`, `GET /transactions.csv`, `GET /receipts/:id/url` | Admin |
| Contact | `POST /messages` | Public |
| | `GET /messages`, `PATCH /messages/:id/read` | Admin |
| Auth | `POST /auth/login`, `POST /auth/logout`, `GET /auth/me` | — |
| Health | `GET /health` | Railway health check |

Conventions:
- **Errors:** `{ "error": { "code", "message", "fields": { "name": "Enter your full name" } } }`.
  The `fields` map lets the form show each error under its field.
- **Status codes:** `400` validation, `401` not logged in, `403` wrong role, `404`,
  `409` already checked in or duplicate.
- **Pagination:** `?page=&limit=` → `{ data, total }`.
- **Paid registrations:** marking one paid, or saving a paid walk-in, also creates a
  `Registration` income transaction.

## 8. Features

### Public site
- **Home:**
  - Hero, then Worship / Fellowship / The Word / Outreach
  - Mission and vision, upcoming events, stories and photos
  - Testimonies carousel (with pause), Support us, join call to action
- **About:** mission, vision, what we do, Facebook call to action
- **Events:** upcoming and past events, plus event pages with date, time, place and fee
  - **Listen and watch:** link cards for podcasts, livestreams, videos and Facebook posts
  - **Add to calendar:** opens Google Calendar pre-filled in Philippine time. The real build
    also offers an `.ics` file for iPhone and Outlook.
  - **Registration only when needed:** events like podcasts and worship nights show
    "Add to calendar" and "No registration needed. Just come!" instead of a form
- **Stories and photos:** blog with cover photos, galleries, a full-screen photo viewer and
  "Listen and watch" links
- **Support us:**
  - Where gifts go
  - GCash with QR code, bank transfer, giving in person
  - More ways to help: pray, volunteer, share
  - Giving FAQ
- **Contact:** form with topics (fellowship, prayer request, events, partnering), plus Facebook
- **Navigation:** hamburger menu on phones and tablets

### Registration and tickets
- Online form with only the name required, plus optional details
- Guardian fields shown for under-18s
- Payment by GCash (reference number) or at the venue
- Ticket page with QR code and code (TYF-XXXX), meant to be screenshotted
- Ticket also emailed if an email is given (SMS later)

### Admin (hamburger menu on phones)
- **Dashboard:** upcoming events, net income this month, balance, unread messages
- **Events:** create, edit, publish and unpublish, with a Google search preview
  - "Needs registration" checkbox (on by default)
  - Links section: type, button text and URL per row, with ＋ to add more
- **Registrations and door check-in:**
  - "Has a ticket": scan the QR code with the phone camera, or type the code. Search by
    name if the ticket is lost.
  - "Walk-in": quick form, registered and checked in at once. Payment by cash, GCash or waived.
  - Results: welcome, already checked in, payment not confirmed (mark paid and check in),
    not found.
  - Counts: registered (online vs walk-in, first-timers), confirmed, awaiting payment,
    checked in.
- **Blog posts:** TipTap editor, photo upload (choose cover, captions), link to an event,
  and a Links section
- **Finance:**
  - **Add several entries at once:** choose the event, date and receipts once, then add rows
    (description, category, amount) with ＋. Shows a running total ("Save 3 expenses").
    Switches between Expenses and Income.
  - Income and expenses in pesos, with categories
  - Filters, totals by category and by event
  - CSV export and private receipt uploads
- **Messages:** contact form inbox
- **Roles:** admin (everything), leader (check-in and registrations), editor (blog)

## 9. Storage
- **Railway Storage Bucket:** S3-compatible, about US$0.015 per GB per month, free egress
  and API calls. Needs the Hobby plan or higher.
- **Uploads:** the API returns a presigned PUT URL, the browser uploads directly to the bucket,
  then the API saves the `media` row.
- **Public photos:** served through `GET /media/:key` with long cache headers. `next/image`
  resizes them and converts them to WebP.
  - **To check:** whether buckets support public URLs, which would make serving them simpler.
- **Private files:** receipts are viewed only through 5-minute presigned GET URLs (admin only).
- **Logo:** stored in the bucket (or set by environment variable), and never committed to
  GitHub.
- **Fallback:** if the blog gets heavy traffic, move public photos to Cloudinary for its CDN
  and automatic resizing.

## 10. SEO
- [ ] `generateMetadata` on every page (title, description, canonical URL)
- [ ] Open Graph and Twitter tags, with event and post cover images
- [ ] JSON-LD: `Organization` (with `sameAs` Facebook), `Event` (location in Toledo City, Cebu,
  price in PHP), `BlogPosting`
- [ ] `sitemap.ts` built from published events and posts, plus `/support`
- [ ] `robots.ts` disallowing `/admin`; registration and ticket pages set to `noindex`
- [ ] Clean slugs, and past events kept as archive pages
- [ ] Blog at `/blog` on the main domain, not a subdomain
- [ ] Sitemap submitted to Google Search Console

## 11. Security and Privacy

### Row-level security (RLS)
Two locks protect the data: role checks in Express, and Postgres row-level security underneath. If an
API route forgets a check, the database still refuses.

- Every API query runs through `withDb(actor, ...)`: one transaction as the restricted `tyf_app` role,
  with `app.user_role`, `app.user_id` and `app.ticket_code` set. This works with a single
  `DATABASE_URL`, including Railway's default superuser. Migrations and seeds use the owner connection.

| Table | PUBLIC | EDITOR | LEADER | ADMIN |
|---|---|---|---|---|
| Event | read published | read all | read all | all |
| Post | read published | all | read all | all |
| Link | read when its event/post is visible | write on posts | read | all |
| Media | read public files | write public files | read public files | all, incl. private receipts |
| Registration | insert online; read own ticket by code | none | read, insert, update | all |
| Transaction | none | none | insert + read own registration income | all |
| Category | none | none | read | all |
| Message | insert | none | none | all |
| Testimony, SiteSetting | read published / read | read | read | all |
| AuditLog | none | insert own | insert own | read + insert (never update/delete) |
| User | none | own row | own row | all (AUTH role: login lookup) |

- Policies: `apps/api/prisma/migrations/20261202090000_row_level_security/migration.sql`.
- Tests: `apps/api/src/lib/db.rls.test.ts` runs every role against a real Postgres, locally and in CI.
  Tests also fail if a module bypasses `withDb` or a table has RLS off.

### Other protections
- Roles checked in Express on every request; Next.js middleware only hides admin pages
- Zod validation on the server for every request, even when the browser already checked
- Rate limiting and Turnstile on public forms
- CORS limited to the website origin, and secure HTTP-only session cookies
- Secrets only in Railway variables, never in code or GitHub
- Consent recorded with each registration (Data Privacy Act of 2012)
- Guardian contact required for under-18s who give their age
- Audit log for admin changes, and soft-deleted transactions

## 12. Local Development
```bash
pnpm install
docker compose up -d db     # Postgres only
pnpm dev                    # Next.js on :3000 and Express on :4000, with hot reload
```
To run the full stack like production:
```bash
docker compose up --build   # db + api + web
```
- **Two API addresses:** `API_URL=http://api:4000` is used by the Next.js server inside Docker.
  `NEXT_PUBLIC_API_URL=http://localhost:4000` is used by the browser and is a build argument.
- **Docker images:** both Dockerfiles use `turbo prune <app> --docker` from the repo root.

## 13. Deployment (Railway)
One Railway project with four parts: **web**, **api**, **PostgreSQL** and a **Storage Bucket**.

| Service | Config |
|---|---|
| api | `apps/api/Dockerfile`; `preDeployCommand = prisma migrate deploy`; `healthcheckPath = /health`; watch `apps/api/**`, `packages/shared/**` |
| web | `apps/web/Dockerfile`; watch `apps/web/**`, `packages/shared/**` |

- **Root directory:** stays at the repo root (the builds need `packages/shared`). Point each
  service at its `railway.toml`.
- **Variables:**
  - **api:** `DATABASE_URL=${{Postgres.DATABASE_URL}}`, `WEB_ORIGIN`, `SESSION_SECRET`,
    bucket endpoint and keys (referenced from the bucket service), `RESEND_API_KEY`,
    `REVALIDATE_SECRET`
  - **web:** `API_URL=http://${{api.RAILWAY_PRIVATE_DOMAIN}}:${{api.PORT}}`,
    `NEXT_PUBLIC_API_URL=https://api.toledoyouthfusion.org`, `REVALIDATE_SECRET`
- **Domains:** `toledoyouthfusion.org` → web, `api.toledoyouthfusion.org` → api.
- **Port:** Express listens on `process.env.PORT`. Set `HOSTNAME=0.0.0.0` for Next.js if needed.
- **Deploys:** every push to `main` deploys, and only the changed app is rebuilt.

## 14. Costs (estimate; check current pricing)
| Item | Cost |
|---|---|
| Railway Hobby (web + api + Postgres) | About US$5–10/month (₱300–600) |
| Railway Storage Bucket | Cents per month |
| Resend email | Free up to 3,000/month |
| Domain (.org) | About ₱700–1,000/year |
| Later: Semaphore SMS | About ₱0.50 per SMS |
| Later: PayMongo (GCash, Maya, cards) | Fee per transaction |

Cheaper alternative: Vercel (Next.js and Express as serverless) + Neon + Cloudinary for ₱0 to
start, with more setup and serverless limits.

## 15. Claude Code Setup
- Copy the UI UX Pro Max, ui-styling and design-system skills into `.claude/skills/` in the TYF
  repo, so every session uses them. Refresh them from the source repo now and then.
- `CLAUDE.md` records the stack, folder layout, brand colours and fonts, API conventions,
  the "only name required" rule and the no-logo-in-GitHub rule.

## 16. Milestones
1. **Setup:** monorepo, shared package, Docker Compose, Railway project, blank deploy
2. **Database and auth:** Prisma schema, migrations, login, roles, audit log
3. **Public site:** layout, home, about, contact, support us, hamburger menu
4. **Events:** admin CRUD, public pages, revalidation, links, Add to calendar (`.ics`),
   optional registration
5. **Registration:** online form, QR tickets, email
6. **Door:** QR scanning, code check-in, walk-ins, mark paid
7. **Blog:** TipTap, photo uploads to the bucket, galleries
8. **Finance:** batch entry of expenses and income, registration income, reports, CSV,
   receipts
9. **SEO and polish:** metadata, JSON-LD, sitemap, accessibility, Lighthouse
10. **Launch:** real content and photos, domain, Search Console, train leaders on check-in

## 17. Open Questions
- [ ] Real GCash number and QR code, and bank details for Support us and registration
- [ ] Launch Night date and venue
- [ ] Real events, photos and testimonies (with permission)
- [ ] Real podcast links (Spotify, YouTube or Facebook) for the TYF Podcast
- [ ] Domain name
- [ ] Confirm "Toledo City, Cebu" and pesos (assumed so far)
- [ ] Do the mission wording ("unites") and the giving FAQ need review by leaders?
- [ ] Who are the first admins, leaders and editors?
