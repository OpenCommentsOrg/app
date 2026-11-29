-- Apply before the application release. Existing comments and callers remain valid.
alter table public.comments add column parent_comment_id uuid;
alter table public.comments add constraint comments_discussion_id_id_key unique (discussion_id, id);
alter table public.comments add constraint comments_parent_same_discussion_fk
  foreign key (discussion_id, parent_comment_id)
  references public.comments (discussion_id, id) on delete restrict;
alter table public.comments add constraint comments_parent_not_self
  check (parent_comment_id is null or parent_comment_id <> id);
create index comments_parent_idx on public.comments (parent_comment_id)
  where parent_comment_id is not null;

create or replace function public.create_public_comment(
  p_discussion_id uuid,
  p_submission_id uuid,
  p_name text,
  p_body text,
  p_current_fingerprint_hex text,
  p_fingerprint_aliases_hex text[],
  p_participant_digest_hex text,
  p_content_fingerprint_hex text,
  p_parent_comment_id uuid
) returns table (
  result_status text,
  was_created boolean,
  id uuid,
  discussion_id uuid,
  name text,
  body text,
  created_at timestamptz,
  parent_comment_id uuid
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
    if v_prior.name is distinct from p_name or v_prior.body is distinct from p_body
      or v_prior.parent_comment_id is distinct from p_parent_comment_id then
      return query select 'idempotency_conflict', false, null::uuid, null::uuid, null::text, null::text, null::timestamptz, null::uuid;
    else
      return query select 'ok', false, v_prior.id, v_prior.discussion_id, v_prior.name, v_prior.body, v_prior.created_at, v_prior.parent_comment_id;
    end if;
    return;
  end if;

  select * into v_discussion from discussions as d where d.id = p_discussion_id for update;
  if not found or v_discussion.lifecycle <> 'active' then
    return query select 'discussion_not_found', false, null::uuid, null::uuid, null::text, null::text, null::timestamptz, null::uuid;
    return;
  end if;

  -- Keep a concurrent moderation action from hiding the parent before this write.
  if p_parent_comment_id is not null then
    perform 1 from comments as parent
    where parent.id = p_parent_comment_id
      and parent.discussion_id = p_discussion_id
      and parent.moderation_status = 'visible'
    for share;
    if not found then
      return query select 'reply_unavailable', false, null::uuid, null::uuid, null::text, null::text, null::timestamptz, null::uuid;
      return;
    end if;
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
    return query select 'rate_limited', false, null::uuid, null::uuid, null::text, null::text, null::timestamptz, null::uuid;
    return;
  end if;
  if v_duplicate_count > 0 then
    return query select 'duplicate_comment', false, null::uuid, null::uuid, null::text, null::text, null::timestamptz, null::uuid;
    return;
  end if;

  insert into abuse_events (
    fingerprint, action_kind, discussion_id, content_fingerprint, time_bucket, expires_at
  ) values (
    v_current_fingerprint, 'comment', p_discussion_id, v_content_fingerprint,
    date_trunc('minute', now()), now() + interval '30 days'
  );

  insert into comments (discussion_id, submission_id, name, body, participant_digest, parent_comment_id)
  values (p_discussion_id, p_submission_id, p_name, p_body, v_current_fingerprint, p_parent_comment_id)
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

  return query select 'ok', true, v_comment.id, v_comment.discussion_id, v_comment.name, v_comment.body, v_comment.created_at, v_comment.parent_comment_id;
end;
$$;

-- Route the old signature through the same implementation during rolling deploys.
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
  result_status text, was_created boolean, id uuid, discussion_id uuid,
  name text, body text, created_at timestamptz
)
language sql
security definer
set search_path = public, pg_temp
as $$
  select result.result_status, result.was_created, result.id, result.discussion_id,
    result.name, result.body, result.created_at
  from public.create_public_comment(
    p_discussion_id, p_submission_id, p_name, p_body,
    p_current_fingerprint_hex, p_fingerprint_aliases_hex,
    p_participant_digest_hex, p_content_fingerprint_hex, null::uuid
  ) as result;
$$;

revoke all on function public.create_public_comment(uuid, uuid, text, text, text, text[], text, text, uuid) from public, anon, authenticated;
grant execute on function public.create_public_comment(uuid, uuid, text, text, text, text[], text, text, uuid) to service_role;
revoke all on function public.create_public_comment(uuid, uuid, text, text, text, text[], text, text) from public, anon, authenticated;
grant execute on function public.create_public_comment(uuid, uuid, text, text, text, text[], text, text) to service_role;
