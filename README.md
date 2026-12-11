# ZUNIK

An original short-video discovery platform. Development is in progress.

## Stack
- React + Vite frontend
- Cloudflare Worker API and static asset hosting
- Cloudflare D1 (optional until configured)

## Current app features
- Vertical short-video feed with category filtering and search
- Like, save, share, mute, pause/play, and report controls
- Guest profile, saved videos, watch history, creator profiles, and local follows
- Local video preview flow (not a permanent upload)

## Database foundation
The D1 schema is in `schema.sql`. It defines users, videos, likes, comments, follows, and reports.

### Configure D1
1. Create a D1 database in the Cloudflare dashboard.
2. Apply the schema with Wrangler:
   ```sh
   npx wrangler d1 execute <DATABASE_NAME> --remote --file=./schema.sql
   ```
3. Add a D1 binding named `DB` to the Worker in the Cloudflare dashboard, pointing to that database.
4. Redeploy the Worker and check `/api/health`. The response should show `"database":true`.

Do not put API keys or passwords in source files. Configure secrets through Cloudflare Worker settings.

## Important status
The D1 schema is a foundation, not a completed social backend. Account registration/login, authenticated likes/comments/follows, and permanent video uploads still need implementation. Until D1 is connected, the app uses demo/local browser data. Local video previews disappear when the page is refreshed.

The project is not production-ready yet.
