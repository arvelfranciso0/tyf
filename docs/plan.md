# Project Plan: Toledo Youth Fusion (TYF) Website

## 1. Overview
Toledo Youth Fusion is a youth movement for Jesus Christ in Toledo City, Cebu, Philippines.

- **Public site:** Home, About, Events, Stories and photos (blog), Support us, Contact
- **Event registration:** online registration with QR tickets, plus walk-in registration at the door
- **Admin:** events, registrations and check-in, blog posts with photos, finance, messages

**Mission:** We, the young people of Toledo City unites to pursue a generation that will follow
Christ and bring impact in the city and beyond.

**Vision:** To transform a generation inside out by encountering the love of Christ that leads to
a relationship with Him.

**Facebook:** https://www.facebook.com/Toledo-Youth-Fusion-1105772126218574/

A clickable prototype (shared privately as a claude.ai artifact) shows the design and every flow below.

## 2. Goals
- Public pages and events that rank well in Google
- Fast on phones and mobile data
- Easy for volunteers to run
- About ₱300–600 per month on Railway
- Respect the Data Privacy Act of 2012

## 3. Architecture
```
Browser ──► Next.js (web) ── REST / JSON ──► Express (api) ──► PostgreSQL (Railway)
            toledoyouthfusion.org            api.toledoyouthfusion.org
                                                              ──► Railway Storage Bucket
                                                              ──► Resend (email)
```
- Public pages: Next.js fetches from the API on the server and caches by tag.
- Admin and forms: the browser calls the API with the session cookie.
- After content changes the API calls `POST /api/revalidate` on Next.js with a secret.

## 4. Design (from the prototype)
- Serif display headings (EB Garamond) + Inter body text.
- Neutral stone palette; brand orange `#F06020` and gold `#F0A010` from the logo as accents only.
- Dark hero with a large feature photo and an overlapping "Next gathering" card.
- Worship / Fellowship / The Word / Outreach row, mission and vision as large serif statements.
- Hamburger menus on phones for both the public site and admin.
- Buttons and inputs at least 44px tall; light and dark mode; visible focus; reduced motion respected.
- Forms show a summary of problems at the top plus an error under each field.

## 5. Data model
See `apps/api/prisma/schema.prisma`: User, Session, Event, Registration, Post, Media, Category,
Transaction, Message, Testimony, SiteSetting, AuditLog.

## 6. REST API (`/api/v1`)
| Area | Endpoints | Access |
|---|---|---|
| Events | `GET /events`, `GET /events/:slug` | Public |
| | `POST /events`, `PATCH /events/:id`, `DELETE /events/:id` | Admin |
| Registration | `POST /registrations` → `{ code, qr }`, `GET /tickets/:code` | Public |
| Door | `POST /checkin` `{ code }`, `POST /registrations/walk-in`, `PATCH /registrations/:id/paid`, `GET /registrations?eventId=&q=` | Leader, admin |
| Blog | `GET /posts`, `GET /posts/:slug` | Public |
| | `POST /posts`, `PATCH /posts/:id` | Editor, admin |
| Uploads | `POST /uploads/sign` → presigned PUT URL, `GET /media/:key` | Editor, admin (sign) |
| Finance | `GET/POST /transactions`, `GET /reports/summary`, `GET /transactions.csv`, `GET /receipts/:id/url` | Admin |
| Contact | `POST /messages` (public), `GET /messages`, `PATCH /messages/:id/read` (admin) | |
| Auth | `POST /auth/login`, `POST /auth/logout`, `GET /auth/me` | |
| Health | `GET /api/health` | Railway |

## 7. Features

### Public site
- **Home:** hero, four pillars, mission and vision, upcoming events, stories and photos,
  testimonies carousel (with pause), Support us, join call to action.
- **About:** mission, vision, what we do, Facebook call to action.
- **Events:** upcoming and past; event page with date, time, place and fee (no capacity).
- **Stories and photos:** blog with cover photos, galleries and a full-screen photo viewer.
- **Support us:** where gifts go; GCash (QR + number), bank transfer, give in person; pray,
  volunteer, share; giving FAQ.
- **Contact:** topics (fellowship, prayer request, events, partnering) plus Facebook.

### Registration and tickets
- Only the name (and consent) is required. Guardian fields for under-18s. GCash (reference) or pay at
  the venue for paid events.
- Ticket page with QR code and code `TYF-XXXX`; emailed when an email is given.

### Admin
- **Dashboard:** upcoming events, net this month, balance, unread messages.
- **Events:** create, edit, publish, with a Google search preview.
- **Registrations and door:** "Has a ticket" (scan QR or type code, search by name) and "Walk-in"
  (quick form, registered and checked in at once; cash, GCash or waived). Results: welcome,
  already checked in (409), payment not confirmed (mark paid and check in), not found.
  Counts: online vs walk-in, first-timers, confirmed, awaiting payment, checked in.
- **Blog posts:** TipTap editor, photo upload, cover choice, captions, link to an event.
- **Finance:** income and expenses in pesos by category, filters, totals by category and event,
  CSV export, private receipts. Paid registrations add income automatically.
- **Messages:** contact inbox. **Roles:** admin, leader (door), editor (blog).

## 8. Storage
Railway Storage Bucket (S3-compatible). Browser uploads to a presigned PUT URL; public photos served
via `GET /media/:key` and resized by `next/image`; receipts are private (5-minute presigned GET).

## 9. SEO
`generateMetadata` on every page; Open Graph images; JSON-LD `Organization` (sameAs Facebook),
`Event` (Toledo City, Cebu; PHP), `BlogPosting`; `sitemap.ts`; `robots.ts` disallows `/admin`;
registration and ticket pages `noindex`; blog at `/blog`.

## 10. Security and privacy
Roles checked in Express; Zod on every request; rate limiting and Turnstile on public forms; CORS to
the website origin; HTTP-only secure cookies; secrets only in Railway variables; consent stored with
each registration; audit log; soft-deleted transactions.

## 11. Deployment (Railway)
Services: web, api, PostgreSQL, Storage Bucket. Each app has `railway.toml` (Dockerfile build,
watch paths). API runs `prisma migrate deploy` before each deploy and exposes `/api/health`.
Domains: `toledoyouthfusion.org` → web, `api.toledoyouthfusion.org` → api.

## 12. Milestones
1. Setup (done: monorepo, shared package, Docker, Railway config, agents)
2. Database and auth: first migration, login, roles, audit log
3. Public site: layout, navigation, home, about, contact, support us
4. Events: admin CRUD, public pages, revalidation
5. Registration: online form, QR tickets, email
6. Door: QR scanning, code check-in, walk-ins, mark paid
7. Blog: TipTap, photo uploads, galleries
8. Finance: transactions, registration income, reports, CSV, receipts
9. SEO and polish: metadata, JSON-LD, sitemap, accessibility
10. Launch: real content and photos, domain, Search Console, train leaders

## 13. Open questions
- Real GCash number and QR code, and bank details
- Launch Night date and venue; real events, photos and testimonies (with permission)
- Domain name; first admins, leaders and editors
- Confirm Toledo City, Cebu and pesos; review mission wording ("unites")
