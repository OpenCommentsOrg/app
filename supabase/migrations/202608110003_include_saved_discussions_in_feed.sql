-- A pasted source is a saved discussion even before its first comment.
-- Preserve comment-derived ranking while including zero-comment discussions.
create or replace function public.list_discussion_feed(
  p_sort text,
  p_snapshot_at timestamptz,
  p_cursor_score integer default null,
  p_cursor_count integer default null,
  p_cursor_activity_at timestamptz default null,
  p_cursor_id uuid default null,
  p_limit integer default 21
) returns table (
  id uuid,
  source_platform text,
  external_media_id text,
  media_kind text,
  visible_comment_count integer,
  last_activity_at timestamptz,
  trending_score integer,
  latest_comment_id uuid,
  latest_comment_name text,
  latest_comment_body text,
  latest_comment_created_at timestamptz
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  with stats as (
    select
      d.id,
      d.source_platform,
      d.external_media_id,
      d.media_kind,
      count(c.id)::int as visible_comment_count,
      greatest(d.created_at, coalesce(max(c.created_at), d.created_at)) as last_activity_at,
      (
        count(c.id) filter (where c.created_at >= p_snapshot_at - interval '24 hours') * 5
        + count(c.id) filter (
          where c.created_at < p_snapshot_at - interval '24 hours'
            and c.created_at >= p_snapshot_at - interval '7 days'
        )
      )::int as trending_score
    from discussions as d
    left join comments as c
      on c.discussion_id = d.id
      and c.moderation_status = 'visible'
      and c.created_at <= p_snapshot_at
    where d.lifecycle = 'active'
      and d.created_at <= p_snapshot_at
    group by d.id
  ), feed as (
    select
      s.*,
      latest.id as latest_comment_id,
      latest.name as latest_comment_name,
      latest.body as latest_comment_body,
      latest.created_at as latest_comment_created_at
    from stats as s
    left join lateral (
      select c.id, c.name, c.body, c.created_at
      from comments as c
      where c.discussion_id = s.id
        and c.moderation_status = 'visible'
        and c.created_at <= p_snapshot_at
      order by c.created_at desc, c.id desc
      limit 1
    ) as latest on true
  )
  select f.* from feed as f
  where p_cursor_id is null
    or case
      when p_sort = 'trending' then (f.trending_score, f.last_activity_at, f.id) < (p_cursor_score, p_cursor_activity_at, p_cursor_id)
      when p_sort = 'most-commented' then (f.visible_comment_count, f.last_activity_at, f.id) < (p_cursor_count, p_cursor_activity_at, p_cursor_id)
      else (f.last_activity_at, f.id) < (p_cursor_activity_at, p_cursor_id)
    end
  order by
    case when p_sort = 'trending' then f.trending_score end desc,
    case when p_sort = 'most-commented' then f.visible_comment_count end desc,
    f.last_activity_at desc,
    f.id desc
  limit least(greatest(p_limit, 1), 51);
$$;

revoke all on function public.list_discussion_feed(text, timestamptz, integer, integer, timestamptz, uuid, integer)
  from public, anon, authenticated;
grant execute on function public.list_discussion_feed(text, timestamptz, integer, integer, timestamptz, uuid, integer)
  to service_role;
