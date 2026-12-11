# ZUNIK Cloudflare D1 setup

The app can keep using its sample feed until a D1 database is connected. The Worker detects an optional D1 binding named `DB`.

## Create and initialize the database

From the repository root, run these commands in a terminal with Wrangler authenticated:

```bash
npx wrangler d1 create zunik-db
npx wrangler d1 execute zunik-db --remote --file=database/schema.sql
```

The first command prints a database ID. Add the binding to `wrangler.json` using that exact ID:

```json
"d1_databases": [
  {
    "binding": "DB",
    "database_name": "zunik-db",
    "database_id": "PASTE_THE_ID_FROM_WRANGLER"
  }
]
```

Keep the existing `assets` and Worker settings in the config. Commit the updated config and redeploy.

## What this enables now

- `GET /api/health` reports whether D1 is reachable.
- `GET /api/feed` reads published public videos from D1 when available; otherwise it falls back to the demo/Pexels feed.
- `POST /api/report` stores reports in D1 when available; otherwise it reports that storage is not connected.

The schema also lays groundwork for accounts, likes, comments, follows, and creator video records. Those features are not enabled yet; authentication, upload storage, and moderation workflows still need implementation. Never put passwords or API secrets in frontend code.
