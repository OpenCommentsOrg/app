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

For the production deployment, set `APP_URL=https://imustcomment.space` and `PRODUCT_NAME=imustcomment`. Keep the localhost `APP_URL` from `.env.example` for local development.

Run `npm run dev:doctor` when setup fails. Public writes default to disabled; use `PUBLIC_WRITES_ENABLED=true` only in local development until the trusted-IP abuse-control slice is complete.

TikTok mobile short links are enabled by default in local development and disabled by default in production. Set `SHORT_LINKS_ENABLED=true` in production only after verifying pinned outbound HTTPS connections in that deployment runtime. Setting it to `false` always fails closed without affecting direct TikTok or Instagram URLs.

## Netlify deployment

Netlify's read-only `SITE_ID` and `URL` variables identify the deployment and its primary domain at build time and function runtime. The app uses that `URL` for canonical metadata and browser-write origin checks, so a stale `APP_URL` containing `www` cannot reject requests after Netlify redirects visitors to the bare domain. Outside Netlify, `APP_URL` remains authoritative. Request `Host` and forwarded-host headers never select the allowed origin. See [Netlify function environment variables](https://docs.netlify.com/build/functions/environment-variables/#netlify-read-only-variables).

Anonymous abuse controls use Netlify's `x-nf-client-connection-ip` header when `SITE_ID` is present, and retain the Vercel client-IP path elsewhere. On Netlify, a missing or malformed connection IP fails closed; generic `x-real-ip` and `x-forwarded-for` headers cannot override it. Netlify documents the connection header in its [platform header guidance](https://answers.netlify.com/t/upcoming-change-stripping-exposed-netlify-headers-from-function-and-proxy-requests/52665).

`APP_URL` and `PRODUCT_NAME` appear in public page metadata. `netlify.toml` excludes these two keys and the obsolete nonsecret `publicWritesEnabled` setting from secret scanning; credentials and HMAC secrets remain scanned. A leftover `publicWritesEnabled=development` variable otherwise matches ordinary framework output because Netlify scans secret values, not variable names.

Remove `publicWritesEnabled` and `SUPABASE_DATABASE_PASSWORD` from Netlify's environment variables. The writes switch is `PUBLIC_WRITES_ENABLED`; this app connects through the Supabase API using its URL and keys, without a database password.

Production Turbopack filesystem caching is disabled because its compiler cache can retain build-time environment values. For the first deploy with this configuration, clear Netlify's build cache and retry the deploy to remove existing `.next/cache/turbopack` files. Later production builds will compile without that persistent cache; development caching remains enabled.

## Verification

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

## Conversation update deployment

Apply `supabase/migrations/202611290001_comment_replies.sql` to Supabase **before** deploying the updated app. For an already-linked hosted project, use `npx supabase db push`. The additive migration preserves existing comments and the previous posting RPC signature for rolling deployments.

Comments accept an optional nullable `parentCommentId` UUID. Responses include `parentCommentId` and a `parentComment` preview, or `null` when the original is unavailable. Replies use the same anonymous limits, reporting, 500-character limit, and idempotent retry contract as comments. Changing the parent requires a new submission key. The display name is a label, not a verified identity.

The composer appears before comments, mobile source media expands on demand, and discussion sharing uses native sharing with clipboard and selectable-link fallbacks. See [engagement rollout](docs/engagement.md) for the pilot and measurement query.

## Current slice

Implemented: editorial homepage, typed server configuration, direct TikTok and Instagram parsing, safe short-link refusal, canonical discussion schema, race-safe create/find, API error envelope, seeded discussion view, and local Supabase setup.

Next: trusted client-IP fingerprinting and abuse limits, idempotent comment posting, reporting, moderation procedures/CLI, embed consent, and browser tests.
