create or replace function public.consume_discussion_create_limit(
  p_current_fingerprint_hex text,
  p_fingerprint_aliases_hex text[]
) returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_alias text;
  v_count integer;
begin
  for v_alias in
    select distinct value from unnest(p_fingerprint_aliases_hex) as aliases(value) order by value
  loop
    perform pg_advisory_xact_lock(('x' || substr(v_alias, 1, 16))::bit(64)::bigint);
  end loop;

  select count(*)::int into v_count
  from abuse_events
  where action_kind = 'discussion'
    and encode(fingerprint, 'hex') = any(p_fingerprint_aliases_hex)
    and created_at >= now() - interval '1 hour';

  if v_count >= 20 then return 'rate_limited'; end if;

  insert into abuse_events (fingerprint, action_kind, time_bucket, expires_at)
  values (
    decode(p_current_fingerprint_hex, 'hex'),
    'discussion',
    date_trunc('minute', now()),
    now() + interval '30 days'
  );
  return 'ok';
end;
$$;

create or replace function public.create_public_comment(
  p_discussion_id uuid,
  p_submission_id uuid,
  p_name text,
  p_body text,
  p_current_fingerprint_hex text,
  p_fingerprint_aliases_hex text[],
  p_participant_digest_hex text,
  p_content_fingerprint_hex text
) returns table (
  result_status text,
  was_created boolean,
  id uuid,
  discussion_id uuid,
  name text,
  body text,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_alias text;
  v_prior comments%rowtype;
  v_discussion discussions%rowtype;
  v_activation discussion_activation_state%rowtype;
  v_comment comments%rowtype;
  v_discussion_count integer;
  v_global_count integer;
  v_duplicate_count integer;
  v_current_fingerprint bytea := decode(p_current_fingerprint_hex, 'hex');
  v_participant_digest bytea := decode(p_participant_digest_hex, 'hex');
  v_content_fingerprint bytea := decode(p_content_fingerprint_hex, 'hex');
begin
  perform pg_advisory_xact_lock(hashtextextended(p_discussion_id::text || ':' || p_submission_id::text, 0));

  select * into v_prior
  from comments as c
  where c.discussion_id = p_discussion_id and c.submission_id = p_submission_id
  limit 1;
  if found then
    if v_prior.name is distinct from p_name or v_prior.body is distinct from p_body then
      return query select 'idempotency_conflict', false, null::uuid, null::uuid, null::text, null::text, null::timestamptz;
    else
      return query select 'ok', false, v_prior.id, v_prior.discussion_id, v_prior.name, v_prior.body, v_prior.created_at;
    end if;
    return;
  end if;

  select * into v_discussion from discussions as d where d.id = p_discussion_id for update;
  if not found or v_discussion.lifecycle <> 'active' then
    return query select 'discussion_not_found', false, null::uuid, null::uuid, null::text, null::text, null::timestamptz;
    return;
  end if;

  for v_alias in
    select distinct value from unnest(p_fingerprint_aliases_hex) as aliases(value) order by value
  loop
    perform pg_advisory_xact_lock(('x' || substr(v_alias, 1, 16))::bit(64)::bigint);
  end loop;

  select
    count(*) filter (
      where ae.discussion_id = p_discussion_id and ae.created_at >= now() - interval '10 minutes'
    )::int,
    count(*) filter (where ae.created_at >= now() - interval '1 hour')::int,
    count(*) filter (
      where ae.discussion_id = p_discussion_id
        and ae.content_fingerprint = v_content_fingerprint
        and ae.created_at >= now() - interval '60 seconds'
    )::int
  into v_discussion_count, v_global_count, v_duplicate_count
  from abuse_events as ae
  where ae.action_kind = 'comment'
    and encode(ae.fingerprint, 'hex') = any(p_fingerprint_aliases_hex)
    and ae.created_at >= now() - interval '1 hour';

  if v_discussion_count >= 5 or v_global_count >= 20 then
    return query select 'rate_limited', false, null::uuid, null::uuid, null::text, null::text, null::timestamptz;
    return;
  end if;
  if v_duplicate_count > 0 then
    return query select 'duplicate_comment', false, null::uuid, null::uuid, null::text, null::text, null::timestamptz;
    return;
  end if;

  insert into abuse_events (
    fingerprint, action_kind, discussion_id, content_fingerprint, time_bucket, expires_at
  ) values (
    v_current_fingerprint, 'comment', p_discussion_id, v_content_fingerprint,
    date_trunc('minute', now()), now() + interval '30 days'
  );

  insert into comments (discussion_id, submission_id, name, body, participant_digest)
  values (p_discussion_id, p_submission_id, p_name, p_body, v_current_fingerprint)
  returning * into v_comment;

  update discussions
  set first_comment_at = coalesce(first_comment_at, now())
  where discussions.id = p_discussion_id;

  select * into v_activation
  from discussion_activation_state as das
  where das.discussion_id = p_discussion_id
  for update;
  if not found then
    insert into discussion_activation_state (
      discussion_id, first_participant_digest, participant_digest_expires_at
    ) values (p_discussion_id, v_participant_digest, now() + interval '30 days');
  elsif v_activation.first_participant_digest is not null
    and v_activation.first_participant_digest <> v_participant_digest
    and v_discussion.created_at >= now() - interval '72 hours' then
    update discussions
    set second_participant_at = coalesce(second_participant_at, now())
    where discussions.id = p_discussion_id;
  end if;

  return query select 'ok', true, v_comment.id, v_comment.discussion_id, v_comment.name, v_comment.body, v_comment.created_at;
end;
$$;

create or replace function public.create_public_report(
  p_comment_id uuid,
  p_reason text,
  p_detail text,
  p_current_fingerprint_hex text,
  p_fingerprint_aliases_hex text[]
) returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_alias text;
  v_count integer;
begin
  for v_alias in
    select distinct value from unnest(p_fingerprint_aliases_hex) as aliases(value) order by value
  loop
    perform pg_advisory_xact_lock(('x' || substr(v_alias, 1, 16))::bit(64)::bigint);
  end loop;

  select count(*)::int into v_count
  from abuse_events as ae
  where ae.action_kind = 'report'
    and encode(ae.fingerprint, 'hex') = any(p_fingerprint_aliases_hex)
    and ae.created_at >= now() - interval '1 hour';
  if v_count >= 10 then return 'rate_limited'; end if;

  insert into abuse_events (fingerprint, action_kind, time_bucket, expires_at)
  values (
    decode(p_current_fingerprint_hex, 'hex'), 'report', date_trunc('minute', now()), now() + interval '30 days'
  );

  if exists (select 1 from comments as c where c.id = p_comment_id) then
    insert into comment_reports (
      comment_id, reason, detail, reporter_fingerprint, fingerprint_expires_at
    ) values (
      p_comment_id, p_reason, p_detail, decode(p_current_fingerprint_hex, 'hex'), now() + interval '30 days'
    )
    on conflict (comment_id, reporter_fingerprint, reported_on)
    where reporter_fingerprint is not null do nothing;
  end if;
  return 'ok';
end;
$$;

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
      count(*)::int as visible_comment_count,
      max(c.created_at) as last_activity_at,
      (
        count(*) filter (where c.created_at >= p_snapshot_at - interval '24 hours') * 5
        + count(*) filter (
          where c.created_at < p_snapshot_at - interval '24 hours'
            and c.created_at >= p_snapshot_at - interval '7 days'
        )
      )::int as trending_score
    from discussions as d
    join comments as c on c.discussion_id = d.id
    where d.lifecycle = 'active'
      and c.moderation_status = 'visible'
      and c.created_at <= p_snapshot_at
    group by d.id
  ), feed as (
    select
      s.*,
      latest.id as latest_comment_id,
      latest.name as latest_comment_name,
      latest.body as latest_comment_body,
      latest.created_at as latest_comment_created_at
    from stats as s
    join lateral (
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

create or replace function public.cleanup_expired_moderation_data()
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_deleted integer;
  v_anonymized integer;
begin
  delete from abuse_events where expires_at <= now();
  get diagnostics v_deleted = row_count;

  update comment_reports
  set reporter_fingerprint = null, fingerprint_expires_at = null
  where fingerprint_expires_at <= now() and reporter_fingerprint is not null;
  get diagnostics v_anonymized = row_count;

  return jsonb_build_object(
    'deletedAbuseEvents', v_deleted,
    'anonymizedReports', v_anonymized
  );
end;
$$;

revoke all on function public.consume_discussion_create_limit(text, text[]) from public, anon, authenticated;
revoke all on function public.create_public_comment(uuid, uuid, text, text, text, text[], text, text) from public, anon, authenticated;
revoke all on function public.create_public_report(uuid, text, text, text, text[]) from public, anon, authenticated;
revoke all on function public.list_discussion_feed(text, timestamptz, integer, integer, timestamptz, uuid, integer) from public, anon, authenticated;
revoke all on function public.cleanup_expired_moderation_data() from public, anon, authenticated;

grant execute on function public.consume_discussion_create_limit(text, text[]) to service_role;
grant execute on function public.create_public_comment(uuid, uuid, text, text, text, text[], text, text) to service_role;
grant execute on function public.create_public_report(uuid, text, text, text, text[]) to service_role;
grant execute on function public.list_discussion_feed(text, timestamptz, integer, integer, timestamptz, uuid, integer) to service_role;
grant execute on function public.cleanup_expired_moderation_data() to service_role;
grant execute on function public.moderate_comment(uuid, text, text, text) to service_role;
grant execute on function public.moderate_discussion(uuid, text, text, text) to service_role;
grant execute on function public.moderate_report(uuid, text, text, text) to service_role;
