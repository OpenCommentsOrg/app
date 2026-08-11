create index if not exists comments_visible_feed_idx
  on public.comments (created_at desc, discussion_id, id desc)
  where moderation_status = 'visible';

create index if not exists abuse_events_action_fingerprint_idx
  on public.abuse_events (action_kind, fingerprint, created_at desc);

create table if not exists public.report_moderation_events (
  id uuid primary key default extensions.gen_random_uuid(),
  report_id uuid not null references public.comment_reports(id) on delete restrict,
  from_state text not null check (from_state in ('open', 'reviewed', 'dismissed', 'actioned')),
  to_state text not null check (to_state in ('reviewed', 'dismissed', 'actioned')),
  reason text not null check (char_length(reason) between 1 and 500),
  operator_identity text not null check (char_length(operator_identity) between 1 and 200),
  created_at timestamptz not null default now(),
  check (from_state <> to_state)
);

alter table public.report_moderation_events enable row level security;

create or replace function public.moderate_comment(
  p_comment_id uuid,
  p_action text,
  p_reason text,
  p_operator_identity text
) returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_status text;
  v_event_id uuid;
begin
  if p_action not in ('hide', 'restore') then raise exception 'invalid comment action'; end if;
  if char_length(trim(p_reason)) not between 1 and 500 then raise exception 'invalid reason'; end if;
  if char_length(trim(p_operator_identity)) not between 1 and 200 then raise exception 'invalid operator'; end if;

  select moderation_status into v_status from comments where id = p_comment_id for update;
  if not found then raise exception 'comment not found'; end if;
  if (p_action = 'hide' and v_status <> 'visible') or (p_action = 'restore' and v_status <> 'hidden') then
    raise exception 'stale comment state';
  end if;

  update comments
  set moderation_status = case when p_action = 'hide' then 'hidden' else 'visible' end,
      hidden_at = case when p_action = 'hide' then now() else null end,
      hidden_reason = case when p_action = 'hide' then trim(p_reason) else null end
  where id = p_comment_id;

  insert into comment_moderation_events (comment_id, action, reason, operator_identity)
  values (p_comment_id, p_action, trim(p_reason), trim(p_operator_identity))
  returning id into v_event_id;
  return v_event_id;
end;
$$;

create or replace function public.moderate_discussion(
  p_discussion_id uuid,
  p_action text,
  p_reason text,
  p_operator_identity text
) returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_from text;
  v_to text;
  v_event_id uuid;
begin
  if char_length(trim(p_reason)) not between 1 and 500 then raise exception 'invalid reason'; end if;
  if char_length(trim(p_operator_identity)) not between 1 and 200 then raise exception 'invalid operator'; end if;
  select lifecycle into v_from from discussions where id = p_discussion_id for update;
  if not found then raise exception 'discussion not found'; end if;
  v_to := case
    when p_action = 'hide' and v_from = 'active' then 'hidden'
    when p_action = 'restore' and v_from = 'hidden' then 'active'
    when p_action = 'remove' and v_from in ('active', 'hidden') then 'removed'
    else null
  end;
  if v_to is null then raise exception 'stale discussion state'; end if;
  update discussions set lifecycle = v_to where id = p_discussion_id;
  insert into discussion_moderation_events (
    discussion_id, from_lifecycle, to_lifecycle, reason, operator_identity
  ) values (p_discussion_id, v_from, v_to, trim(p_reason), trim(p_operator_identity))
  returning id into v_event_id;
  return v_event_id;
end;
$$;

create or replace function public.moderate_report(
  p_report_id uuid,
  p_action text,
  p_reason text,
  p_operator_identity text
) returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_state text;
  v_event_id uuid;
begin
  if p_action not in ('reviewed', 'dismissed', 'actioned') then raise exception 'invalid report action'; end if;
  if char_length(trim(p_reason)) not between 1 and 500 then raise exception 'invalid reason'; end if;
  if char_length(trim(p_operator_identity)) not between 1 and 200 then raise exception 'invalid operator'; end if;
  select state into v_state from comment_reports where id = p_report_id for update;
  if not found then raise exception 'report not found'; end if;
  if (p_action = 'reviewed' and v_state <> 'open')
    or (p_action = 'dismissed' and v_state not in ('open', 'reviewed'))
    or (p_action = 'actioned' and v_state not in ('open', 'reviewed')) then
    raise exception 'stale report state';
  end if;
  update comment_reports set state = p_action where id = p_report_id;
  insert into report_moderation_events (report_id, from_state, to_state, reason, operator_identity)
  values (p_report_id, v_state, p_action, trim(p_reason), trim(p_operator_identity))
  returning id into v_event_id;
  return v_event_id;
end;
$$;

revoke all on function public.moderate_comment(uuid, text, text, text) from public, anon, authenticated;
revoke all on function public.moderate_discussion(uuid, text, text, text) from public, anon, authenticated;
revoke all on function public.moderate_report(uuid, text, text, text) from public, anon, authenticated;
