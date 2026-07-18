# Children Skill Challenges

Private, mobile-first family web app (POC). A parent helps Avery earn **Ziggy** back by completing and approving 3 skill challenges.

## Stack

- Next.js (App Router) + React + TypeScript
- Tailwind CSS
- Neon Postgres via `@neondatabase/serverless` (server-only)
- Deploy on Vercel

## Create a Neon database

1. Sign up at [Neon](https://neon.tech) and create a project.
2. Copy the connection string (`DATABASE_URL`) from the Neon dashboard.
3. Choose a long random setup secret for first-run household creation (store it somewhere safe; it is only needed once).

## Environment variables

Copy `.env.example` and fill in values locally:

```bash
cp .env.example .env.local
```

Required:

| Variable | Where used | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Server only | Neon Postgres connection string |
| `HOUSEHOLD_SETUP_SECRET` | Server only | Secret required on first-run setup |

Never prefix these with `NEXT_PUBLIC_`.

## Local development

```bash
npm install
npm run dev
```

Open the app on your phone or desktop browser. If no household exists, you will see first-run setup.

## Deploy on Vercel

1. Push this repo to GitHub and import it in Vercel.
2. In the Vercel project → **Settings → Environment Variables**, add:
   - `DATABASE_URL`
   - `HOUSEHOLD_SETUP_SECRET`
3. Deploy. No post-deploy migration step is required — tables and seed are created idempotently on first request.

## First-run setup (on a phone)

1. Open the Vercel URL on a parent phone.
2. Enter the setup secret, a family name, and a **6-digit Parent PIN**.
3. Submit. The app creates:
   - one household
   - child **Avery**
   - goal **Ziggy** (3 approvals required)
   - three starter challenges
   - a “Ziggy quest started” activity event
4. The child-facing board is always visible. Tap **Locked 🔒**, enter the Parent PIN, then manage challenges.
5. Open the same URL on a second phone — both share one household through Neon (polls ~every 15s while visible).

## Parent PIN

- Required for add/edit challenge, status changes, behavior notes, and settings.
- Stored as a salted hash; session is an httpOnly cookie (30 minutes inactivity).
- Use **Lock** to end the parent session immediately.

## Scripts

```bash
npm run dev    # development server
npm run build  # production build
npm start      # serve production build
npm run lint   # eslint
```
