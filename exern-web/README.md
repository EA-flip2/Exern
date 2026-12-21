# Exern Group website

Next.js marketing site with a Supabase-backed content admin at `/admin`.

## Environment variables

Copy `.env.example` to `.env.local` and fill:

| Variable | Where it is used |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Browser and server Supabase client |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public reads and signed-in admin session |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only seeding / privileged scripts (never expose to the browser) |

## Database migrations

SQL lives in `supabase/migrations/`. Applied migrations on the linked project:

1. `admin_cms_schema` — tables, `is_admin()`, RLS, `site-media` bucket
2. `storage_harden` — admin-only storage writes, grants, favicon mime types
3. `seed_content` — idempotent default text, images slots, events, FAQs, social, partners

To apply locally with the Supabase CLI (optional):

```bash
npx supabase db push
```

Or apply each file from the Supabase SQL editor in order.

## First admin user

There is no public sign-up for admins.

1. In Supabase → Authentication, create a user (email + password).
2. Copy that user’s UUID.
3. Insert them into `admins`:

```sql
insert into public.admins (user_id)
values ('PASTE-AUTH-USER-UUID-HERE');
```

4. Open `/admin` and sign in with that email and password.

## Default media

Seed rows point at paths in the public `site-media` bucket. To (re)upload the current `public/images` files:

```bash
node scripts/upload-site-media.mjs
```

Requires `SUPABASE_SERVICE_ROLE_KEY` in `.env.local`.

## Admin uploads

Admins upload through `/api/admin/upload`. The route:

- requires a signed-in user in `admins`
- sniffs the real file type (JPG / PNG / WebP / SVG; ICO for favicon only)
- auto-rotates, strips metadata, never upscales, converts photos to WebP at quality 90
- stores under `site-media` with a timestamped filename
- updates `site_images`, `events`, `event_images`, or `partners`
- rolls back the storage object if the database write fails
- revalidates the public CMS cache

## Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and [http://localhost:3000/admin](http://localhost:3000/admin).
