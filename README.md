# ZUNIK

An original short-video discovery platform. Hosting migration is being prepared on the isolated `hosting/netlify-migration` branch.

## Current migration stack
- React + Vite frontend
- Netlify Functions for the initial API routes
- Supabase Auth, Postgres and private Storage: schema foundation prepared, connection still pending
- GitHub Actions build check

## Current app features
- Vertical short-video feed with category filtering and search
- Like, save, share, mute, pause/play, and report controls
- Guest profile, saved videos, watch history, creator profiles, and local follows
- Local video preview flow (not a permanent upload)

## Safe migration status
- This branch is separate from `main`; the existing production setup is not changed by these commits.
- Netlify build and SPA/API routing configuration is included.
- Netlify Functions currently serve the sample feed and health status.
- Signup/login deliberately return a setup-pending response until Supabase Auth is connected. The app must not pretend that an account was created when no secure account store is available.
- Reports are not persisted yet.
- Permanent video upload and signed playback URLs are not connected yet.
- Do not switch the production domain or remove the previous host until the replacement has passed deployment, API, auth, upload, and playback checks.

## Supabase database foundation
The SQL in `supabase/schema.sql` creates:
- Profiles linked to Supabase Auth users
- Videos, likes, comments, follows, and reports
- Row Level Security policies for user-owned records
- A private `videos` Storage bucket with per-user upload paths and published-video read policy

When ready:
1. Create a Supabase project.
2. Open **SQL Editor** and run the complete `supabase/schema.sql` file.
3. Keep the Storage bucket private. The SQL creates it and applies access policies.
4. Connect the frontend using the project URL and publishable/anon key. Never put a service-role key in browser code.
5. Finish the Supabase Auth and Storage integration before enabling sign-up or uploads.

## Netlify setup (when code is ready)
1. Import this GitHub repository into Netlify.
2. Select branch `hosting/netlify-migration` for the preview deployment.
3. Build command: `npm install && npm run build`
4. Publish directory: `dist`
5. Functions directory: `netlify/functions`

## Existing Cloudflare setup
The original Cloudflare Worker and D1 implementation remain on `main`. The migration branch does not delete or modify the old database. Existing user/video data is not automatically copied to Supabase; any data migration must be separately planned, exported, and verified before a production cutover.

## Important
This is not production-ready yet. Supabase connection, real authentication, persistent reports, permanent uploads, signed video playback, and end-to-end deployment checks are still required.
