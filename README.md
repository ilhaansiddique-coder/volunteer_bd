# VBT — Volunteer Bangladesh Trust

Volunteer Bangladesh Trust website, served at `https://volunteerbd.org/`.

Monorepo: NestJS 11 + Prisma 6 + PostgreSQL 16 backend, Next.js 16 frontend (Tailwind 4). Content is API/DB-driven. The admin UI is served at `/admin`.

## Local development

```bash
cp .env.example .env
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local

# PostgreSQL 16 or newer must be running. With Docker, start the local database
# using `docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d postgres`.
# For the host-run backend, backend/.env should use the local URI shown in its example.

cd backend && npm install && npx prisma migrate deploy && npm run db:seed
cd ../frontend && npm install

# from VBT/
npm install
npm run dev
```

- Site: http://localhost:3005/
- Admin: http://localhost:3005/admin
- API: http://localhost:4005/api/v1
- Swagger: http://localhost:4005/api/docs
- Admin: `admin@vbt.world` / `admin123`

Run `npm run dev` from the `VBT` directory and keep that terminal open: it starts
the backend and waits for its health check before launching the frontend, avoiding
failed API proxy requests during startup. VBT uses ports 3005/4005 so it can run
alongside the parent FlynGo app on 3000/4000. The frontend reads `BACKEND_URL`
from `frontend/.env.local`; the root scripts do not override it. Docker keeps its
internal 3000/4000 ports. Opening http://localhost:3005 serves the site at the
domain root.

### Guest donations with a member reference

Public forms follow a manual-payment flow: enter donation details, transfer to a
displayed account, then select **Submit payment proof**. A transaction reference
or an uploaded receipt is sufficient on the donation form; submissions remain
pending until admin verification. The compact homepage form opens payment details
before submitting anything.

The website's payment return page is available at `/payment/return` (or
`/VBT/payment/return` when the configured base path is `/VBT`). Configure the
gateway's Return URL with the matching absolute website URL. This route displays
the gateway return outcome but does not verify or authorize transactions; the
current donation flow remains manual and donations require admin verification.

Membership applications collect the required contact details first and keep
optional sections expandable. Apply first, wait for approval, then pay through
`/VBT/donate?fund=membership`; this link preselects **Membership Donation**. The
application form does not collect payment before approval. Fees come from the
configured membership categories rather than a separate hardcoded price list.

The public navigation supports keyboard focus trapping, Escape and focus return
for both mobile menus. Browser zoom remains enabled. Programme illustrations are
local SVG assets and can be replaced with actual field photography through CMS.
Demonstration events should remain unpublished (draft) in each environment's CMS;
publication state is database content and does not transfer with a Git push.

### Admin navigation and page builder

Open **Admin → Navigation** to create and arrange navigation items. Leave the
parent field empty for a top-level item; select a parent to create a dropdown
item. English and Bengali labels must be unique. A menu with children is a
group only: its own page is retained in the database but hidden from public
navigation. Leaf menus have their own page.

Navigation menus and page-builder content are database-backed, so admin edits
do not transfer with a Git push. The navigation sync migration converts the
legacy seeded menu tree to the current bilingual menu structure during deploy;
future admin edits still need an explicit data export/import to move between
environments.

Edit the homepage's bilingual About & Pillars content under **Admin → CMS
Content → About & Pillars**. Pillar cards, Connect cards, and page-builder feature
cards share a searchable Lucide icon picker.

Create or update the Chairman and Secretary entries under **Admin → CMS Content
→ Leadership Messages**. Each role can have one bilingual message and portrait;
enabled messages appear in two columns after **Ongoing Activities** on the
homepage.

Use **Design page layout** on a leaf menu to add rows and choose one to four
responsive columns per row. Add and edit content blocks in each column, save a
draft, preview it, then publish it to make it public. Forms can be added as
blocks with bilingual labels and text, email, phone, long-text, or dropdown
fields. Their submissions are rate-limited and are available to admins under
**Form submissions**, where status and internal notes can be updated.

The same live page tree is available under **Admin → CMS Content → Navigation
pages**. Use it to find and preview any top-level or nested page, then open its
page builder. Create, rename, nest, hide, or remove menu items under
**Admin → Navigation**; CMS page listings update from the database automatically.

The bilingual **Blog & Articles** page at `/pages/blog-articles` lists all
published Blog Posts from the CMS. The homepage shows the three newest posts,
and each card opens its article page. `/blog` redirects to the CMS-managed
listing; existing `/blog/<slug>` article links remain available.

Opening the builder for an existing legacy page starts with its current content
in the design preview and editable blocks. The About Us page is populated from
its current CMS introduction, image, feature cards, and live organization
settings. These imported layouts begin as drafts; the public design changes
only after publishing. New pages with no content open as clean layouts.

Page actions are selected from approved backend operations; the builder does
not execute admin-entered code or SQL. Images, videos, and attachments use
site paths or HTTPS URLs. A media upload/library, database autocomplete, and
admin-defined collections are not part of the current builder.

The donation form accepts an optional member ID without requiring login. It stores
that ID as an unverified reference and does not look up or reveal member details.
In Admin → Payments, inspect the donation, verify the payment and member records,
then explicitly confirm the member ID before authorizing the link. Only approved
memberships can be linked. Verified donations appear in the owning account's
history; reversing authorization removes the link. Ordinary donations do not
renew a membership or count as membership-fee payments.

The separate **Membership Donation** dropdown option looks up an approved
member's registered email or phone and displays their saved fee as a read-only
amount. Shared contacts require a member ID to disambiguate. This flow records a
pending `MemberPayment` for admin verification, using the server's fee rather
than a user-entered amount. The lookup shows the requested name, email, phone,
membership type and fee so the payer can confirm the recipient. It does not
return internal IDs, identity documents, addresses or admin notes. Paid lifetime
memberships and zero-fee memberships have no fee to
pay here; they can still donate to the ordinary funds.

Apply migrations and regenerate the Prisma client when deploying this change:
`npm run db:migrate:prod` and `npm --prefix backend run db:generate` from `VBT/`.

Docker (build from source):

```bash
npm run docker:dev
```

## Local Postgres (this dev machine)

A standalone PostgreSQL 18 instance is started with `initdb`/`pg_ctl` on
`127.0.0.1:5433` (user/password `vbt`, db `vbt`) because Docker is not
available in this shell:

```bash
/usr/lib/postgresql/18/bin/initdb -D /tmp/opencode/vbt-pg -U vbt --pwfile=/tmp/opencode/vbt-pw -A md5 -E UTF8 --locale=C.UTF-8
/usr/lib/postgresql/18/bin/pg_ctl -D /tmp/opencode/vbt-pg -l /tmp/opencode/vbt-pg/log \
  -o "-p 5433 -h 127.0.0.1 -c unix_socket_directories=/tmp/opencode" start
/usr/lib/postgresql/18/bin/pg_ctl -D /tmp/opencode/vbt-pg stop     # to stop
```

## Coolify

1. Create a **separate PostgreSQL 16** resource. Copy its **internal** `DATABASE_URL`
   (host of the form `hpp6…:5432` only resolves inside Coolify's Docker network —
   use it in the backend's env on Coolify, not from outside).
2. Deploy this stack (`docker-compose.yml`) or two apps (backend + frontend images).
3. Backend env: `DATABASE_URL=<Coolify internal Postgres URL>`, `JWT_ACCESS_SECRET`, `FRONTEND_URL=https://volunteerbd.org`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`. Configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, and optionally `SMTP_FROM` to deliver password-reset links. Production does not expose reset tokens when SMTP is unavailable.
4. Frontend env: `BACKEND_URL=http://backend:4000` (internal), `NEXT_PUBLIC_SITE_URL=https://volunteerbd.org`, `NEXT_PUBLIC_VBT_USE_BASEPATH=false`.
5. Attach `https://volunteerbd.org` to the frontend service in Coolify and route the domain root to frontend `:3000`.
6. Migration + seed run automatically on backend start (`docker-entrypoint.sh`):
   `prisma migrate deploy` → `node prisma/seed.js` → `node dist/src/main`. A migration
   failure stops backend startup so deployment health checks expose the problem.
   The navigation sync migration converts the legacy seeded tree to the current
   bilingual structure on the next deploy. To migrate the Coolify DB from outside,
   toggle the Postgres resource **"Make it publicly available"** and use its public
   URL with `npx prisma migrate deploy` (then revert).

For a sub-path deployment, set `NEXT_PUBLIC_VBT_USE_BASEPATH=true`, `NEXT_PUBLIC_VBT_BASE_PATH=/VBT`, and rebuild the frontend.

Images (when published):

- `ghcr.io/ilhaansiddique-coder/volunteerbd-backend:main`
- `ghcr.io/ilhaansiddique-coder/volunteerbd-frontend:main`

Donations store a reference only (`PENDING`). No payment gateway is wired.
Approved members can apply for CLUB membership from their account; admins review applications under Members. Approved club members get a Donate link that pre-fills their member ID for admin verification. Category chat rooms are limited to approved members in that category, with admin moderation at **Admin → Member Chat**.
