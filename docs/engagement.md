# Engagement rollout

Apply the comment-replies migration to Supabase before deploying the application. No authentication, browser database client, or Realtime service is introduced.

For the early beta, choose a small set of real public posts and invite willing testers to leave a thought and bring another person into the conversation. Use genuine participant comments. Review reports through the existing moderation commands.

Compare weekly cohorts before and after the release with this read-only query in the Supabase SQL editor. Only include discussions at least 72 hours old so every cohort has the same activation window; exclude the local seed fixture.

```sql
select
  date_trunc('week', created_at) as cohort_week,
  count(*) as discussions,
  round(100.0 * count(*) filter (
    where first_comment_at <= created_at + interval '72 hours'
  ) / nullif(count(*), 0), 1) as first_comment_pct,
  round(100.0 * count(*) filter (
    where second_participant_at <= created_at + interval '72 hours'
  ) / nullif(count(*), 0), 1) as second_participant_pct
from public.discussions
where created_at <= now() - interval '72 hours'
  and external_media_id <> 'seed-video'
group by 1
order by 1;
```

Second-participant detection is an existing discussion-scoped IP-derived heuristic, not a count of verified people. Shared networks and changing IP addresses affect it. These rates measure discussion activation, not visitor conversion or completed shares; this release adds no browsing analytics. Evaluate small cohorts alongside direct tester feedback and moderation volume.
