# Gourney

Plan trips and meetups around friends' availability. Mobile-first web app.

Stack: React + TypeScript + Vite, Tailwind CSS v3, React Router, Supabase (auth, Postgres, RLS).

## Run locally

```bash
npm install
cp .env.example .env.local   # then fill in the two values (see below)
npm run dev                  # http://localhost:5173
npm test                     # unit tests
```

## Supabase setup (one-time)

1. Create a project at https://supabase.com/dashboard (free tier is fine). Pick a region near your users and save the database password somewhere safe. The app doesn't need it.
2. **Project Settings → API**: copy the **Project URL** into `VITE_SUPABASE_URL`, then copy the **anon / publishable** key into `VITE_SUPABASE_ANON_KEY` in `.env.local`. Never use the `service_role` / secret key in the app.
3. **Authentication → Sign In / Providers → Email**:
   - Enable Email provider: **on**
   - Confirm email: **on** (see docs/decisions.md #11)
   - Minimum password length: **8**
   - Password requirements: **No required characters**
   - Leaked password protection: **off** (otherwise some 8+ character passwords get rejected without a clear reason)
4. **Authentication → URL Configuration**: Site URL `http://localhost:5173`. Add `http://localhost:5173/**` to Redirect URLs.
5. **Run the database migrations** (each file in `supabase/migrations/`, oldest first):
   - Open **SQL Editor → New query**, paste the whole file, click **Run**. You should see "Success. No rows returned".
   - Or with the Supabase CLI: `supabase link --project-ref <your-ref>` then `supabase db push`.
   - Check: **Table Editor** shows a `profiles` table, **Authentication → Policies** lists two policies on it, and **Storage** shows a public `avatars` bucket.
   - After the trips migrations (`20261210…`): **Table Editor** also shows `trips`, `trip_members`, `trip_days` and `trip_stops`, and **Storage** shows a public `trip-covers` bucket.
   - After `20261210000003_trip_coordinates.sql`: `trips` has `destination_lat` / `destination_lon` columns and `trip_days` has `start_lat` / `start_lon`.

### Email limits while testing

Supabase's built-in email service is for testing only:

- **It only sends to members of your Supabase organization.** Signing up with any other address fails ("Supabase can't send email to this address yet…"). Use the email you log in to Supabase with, or invite a teammate under **Organization → Team**.
- **It sends only a few emails per hour** (about 2 on the free plan). Too many sign-ups in a row show "Too many attempts. Wait a minute and try again."

To sign up with any address, either turn **Confirm email** off for local testing (sign-up then logs straight in), or set up your own SMTP (e.g. Resend, Brevo or Gmail) under **Authentication → Emails → SMTP Settings**.

## Place search (Geoapify, one-time)

Destination and Start at search places through [Geoapify](https://www.geoapify.com) (OpenStreetMap data; free for 3,000 searches a day, commercial use allowed with its credit, which the app shows).

1. Sign up at https://myprojects.geoapify.com and create a project (e.g. `gourney`).
2. Copy its **API key** into `.env.local`: `VITE_GEOAPIFY_KEY=...` and restart `npm run dev`.
3. Recommended: in the project's API key settings, allow only your sites (`http://localhost:5173`, and your real domain later). The key is visible in the browser, so this is what protects it.

Without a key the app falls back to the free public Photon server, which is often too slow to answer.

## Tests

```bash
npm test          # unit and page tests (no network)
npm run test:db   # database migrations + row-level security tests (pgTAP)
```

## Design assets

Figma exports live in `src/assets/gourney/`. Artwork with shading filters, the auth-page backgrounds and the favicons are generated from them:

```bash
npm run assets:build
```

`npm run test:db` needs a local Postgres 15+ with pgTAP (e.g. `brew install postgresql@16 pgtap` on macOS). With Docker and the Supabase CLI you can run `supabase test db` instead.

Design decisions and inconsistencies are logged in [docs/decisions.md](docs/decisions.md).
