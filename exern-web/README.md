# Exern Group website

Next.js marketing site with a Supabase-backed content admin at `/admin`.

## Environment variables

Copy `.env.example` to `.env.local` and fill:

| Variable | Where it is used |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Browser and server Supabase client |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public reads and signed-in admin session |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only seeding, visitor questions, and privileged scripts (never expose to the browser) |
| `RESEND_API_KEY` | Optional. Sends question alerts and replies. Skipped when empty |
| `RESEND_FROM_EMAIL` | Optional. From address for those emails |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Optional. Shows the Turnstile widget when set |
| `TURNSTILE_SECRET_KEY` | Optional. Checks the Turnstile token on the server |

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

## Visitor questions

Published FAQs live in `faqs`. The footer shows up to 4 rows with `show_in_footer` turned on (the first four by order, until an admin changes it). The limit is `FOOTER_FAQ_LIMIT` in `lib/faq.ts`.

Visitors can ask a question at `/faqs`. The server route checks a honeypot field, rejects submits faster than 3 seconds, and allows 5 questions per IP each hour. Each question gets a private link at `/faqs/question/[token]`. That page shows only that question. The public cannot read `faq_questions` directly.

Replies are sent by email only when both `RESEND_API_KEY` and `RESEND_FROM_EMAIL` are set. Without them, replies are still saved and shown on the private link, and no email is sent. A new question can also notify support@exerngroup.com when those same keys are set.

Optional spam check: set `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` to require Cloudflare Turnstile. Leave both empty to skip it.

## Instructions (See It in Action)

The homepage tab is driven by `instruction_sets`, `instruction_media`, and `instruction_steps`. Edit them in **/admin → Instructions (See It in Action)**. A longer walkthrough is in `docs/ADMIN_GUIDE.txt` and at `/admin/help`.

- Images: JPG / PNG / WebP, 10 MB
- Video files: MP4 / WebM, 50 MB (storage bucket limit)
- Video links: YouTube or Vimeo (embedded with youtube-nocookie / player.vimeo.com)
- You can set a thumbnail on every video
- Public visitors only see published sets

## Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and [http://localhost:3000/admin](http://localhost:3000/admin).
