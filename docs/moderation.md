# Moderation runbook

Anonymous public comments require an operator. Set `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `OPERATOR_IDENTITY` for the authenticated deployment identity running the command. Never put the service-role key or operator identity in browser-visible environment variables.

## Daily queue

```bash
npm run moderation:queue
```

Review open reports oldest first. Reports never hide comments automatically.

## Actions

```bash
npm run moderation:comment -- --id <comment-uuid> --action hide --reason "policy reason"
npm run moderation:comment -- --id <comment-uuid> --action restore --reason "review complete"
npm run moderation:discussion -- --id <discussion-uuid> --action hide --reason "policy reason"
npm run moderation:discussion -- --id <discussion-uuid> --action restore --reason "review complete"
npm run moderation:discussion -- --id <discussion-uuid> --action remove --reason "legal removal"
npm run moderation:report -- --id <report-uuid> --action reviewed --reason "triaged"
npm run moderation:report -- --id <report-uuid> --action dismissed --reason "no violation"
npm run moderation:report -- --id <report-uuid> --action actioned --reason "comment hidden"
```

Each command validates arguments, performs one database procedure, and prints its immutable audit-event ID. A stale or invalid transition fails without changing state.

## Retention

Run `npm run moderation:cleanup` daily. It deletes expired abuse events and removes expired reporter fingerprints while retaining the report record.

Keep `PUBLIC_WRITES_ENABLED=false` until the queue, hide/restore, report disposition, cleanup, and trusted Vercel IP extraction have all passed against production infrastructure.
