# ZUNIK V2 project layout

```text
zunik/
├── worker/
│   ├── index.js          # Hono entry point (Step 2)
│   ├── lib/              # Auth, validation, rate-limit helpers (Step 2)
│   └── routes/           # Feed, upload, social, profile, explore, admin (Step 3)
├── public/               # Static frontend assets (Step 4)
├── migrations/           # D1 schema migrations
├── dist/                 # Built frontend output (generated)
├── schema.sql            # Fresh D1 database schema
├── seed.sql              # 10 public demo video records
├── wrangler.toml         # Cloudflare D1/R2/KV/Assets bindings
└── README.md
```

## Step 1 notes

- The V2 work is isolated on `v2/cloudflare-hono`; production `main` is unchanged.
- `wrangler.toml` intentionally contains resource-ID placeholders. Replace them only after creating the D1 database and KV namespace; the R2 bucket must be named `zunik-media`.
- `seed.sql` creates demo-only accounts with non-login placeholder password hashes. They are feed creators, not usable accounts.
- Demo MP4s are externally hosted sample assets. New user uploads will use R2 in later steps.
- Apply `schema.sql` before `seed.sql` to a fresh V2 D1 database. Do not run these against an existing production database.
- Sessions are designed for KV in V2; no session tokens are stored in D1.
