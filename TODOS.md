# Deferred Product Work

These items were intentionally excluded from the independent media discussion MVP during CEO review on 2026-08-08.

## Realtime comment updates

- What: deliver newly accepted comments to open discussion pages without manual refresh.
- Why deferred: asynchronous participation is enough to validate whether independent discussions attract a second participant.
- Pros: livelier shared sessions and fewer refreshes.
- Cons: adds subscriptions, connection lifecycle, ordering, moderation-race, and operational complexity.
- Context: Supabase Realtime is explicitly not part of the MVP runtime contract.
- Effort: M
- Priority: P2
- Depends on: evidence of overlapping live participation in activation analytics.

## Authenticated moderation dashboard

- What: add a private web inbox for reports, comment/discussion actions, audit history, and queue metrics.
- Why deferred: audited operator CLI commands are sufficient for the controlled launch.
- Pros: faster triage, clearer ownership, safer delegation.
- Cons: requires authentication, authorization, session security, and a larger admin attack surface.
- Context: the MVP must ship complete CLI operations for comments, discussions, and report disposition first.
- Effort: M
- Priority: P2
- Depends on: report volume or queue age proving that CLI operations are the response bottleneck.

## Installable mobile share target

- What: make the product an installable share destination from mobile platform share sheets.
- Why deferred: browser support and installation behavior are uneven, while Web Share and Copy Link test the core channel with less friction.
- Pros: shorter creation path from TikTok or Instagram.
- Cons: installation education, platform-specific behavior, and maintenance overhead.
- Context: preserve canonical web links as the durable distribution mechanism.
- Effort: M
- Priority: P3
- Depends on: measured mobile creation/share demand and verified target-platform support.

## Source metadata snapshots

- What: retain permitted source title, creator label, caption excerpt, or thumbnail to preserve context after media disappears.
- Why deferred: provider permissions, privacy, copyright, refresh policy, and deletion behavior need a separate review.
- Pros: discussions remain more understandable after source removal.
- Cons: adds policy exposure, stale-data behavior, storage, refresh jobs, and takedown complexity.
- Context: MVP stores only platform, external ID, media kind, and normalized source URL.
- Effort: M
- Priority: P3
- Depends on: observed context loss plus provider-policy and counsel review.
