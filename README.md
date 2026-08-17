# imustcomment

A public discussion page for TikTok and Instagram media whose conversation needs somewhere else to live.

## Stack

- Next.js App Router
- Supabase through one server-only service using the anonymous and service-role clients
- SQL migrations managed by the Supabase CLI
- No Supabase Auth, browser database client, Realtime, or Storage

## Local setup

Prerequisites: Node 20+, npm 11+, and Docker.

```bash
npm install
npm run dev:setup
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The setup command preserves an existing `.env.local`, starts local Supabase, applies migrations, and loads a provider-independent seed discussion.

For hosted Supabase, set `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`. All access goes through the server-only Supabase service; the service-role key is never exposed to the browser.

For the production deployment, set `APP_URL=https://www.imustcomment.space` and `PRODUCT_NAME=imustcomment`. Keep the localhost `APP_URL` from `.env.example` for local development.

Run `npm run dev:doctor` when setup fails. Public writes default to disabled; use `PUBLIC_WRITES_ENABLED=true` only in local development until the trusted-IP abuse-control slice is complete.

TikTok mobile short links are enabled by default in local development and disabled by default in production. Set `SHORT_LINKS_ENABLED=true` in production only after verifying pinned outbound HTTPS connections in that deployment runtime. Setting it to `false` always fails closed without affecting direct TikTok or Instagram URLs.

## Verification

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

## Current slice

Implemented: editorial homepage, typed server configuration, direct TikTok and Instagram parsing, safe short-link refusal, canonical discussion schema, race-safe create/find, API error envelope, seeded discussion view, and local Supabase setup.

Next: trusted client-IP fingerprinting and abuse limits, idempotent comment posting, reporting, moderation procedures/CLI, embed consent, and browser tests.
