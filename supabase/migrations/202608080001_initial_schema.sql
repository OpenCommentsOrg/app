create extension if not exists pgcrypto with schema extensions;

create table public.discussions (
  id uuid primary key default extensions.gen_random_uuid(),
  source_platform text not null check (source_platform in ('tiktok', 'instagram')),
  external_media_id text not null check (char_length(external_media_id) between 1 and 128),
  media_kind text not null check (media_kind in ('video', 'post', 'reel')),
  normalized_source_url text not null check (
    char_length(normalized_source_url) <= 2048
    and normalized_source_url like 'https://%'
  ),
  lifecycle text not null default 'active' check (lifecycle in ('active', 'hidden', 'removed')),
  first_comment_at timestamptz,
  share_attempted_at timestamptz,
  second_participant_at timestamptz,
  created_at timestamptz not null default now(),
  unique (source_platform, external_media_id)
);

create table public.discussion_activation_state (
  discussion_id uuid primary key references public.discussions(id) on delete restrict,
  creator_session_digest bytea,
  creator_session_expires_at timestamptz,
  first_participant_digest bytea,
  participant_digest_expires_at timestamptz,
  manually_confirmed_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.comments (
  id uuid primary key default extensions.gen_random_uuid(),
  discussion_id uuid not null references public.discussions(id) on delete restrict,
  submission_id uuid not null,
  name text check (name is null or char_length(name) between 1 and 50),
  body text not null check (char_length(body) between 1 and 500),
  moderation_status text not null default 'visible' check (moderation_status in ('visible', 'hidden')),
  hidden_at timestamptz,
  hidden_reason text,
  participant_digest bytea,
  created_at timestamptz not null default now(),
  unique (discussion_id, submission_id),
  check (
    (moderation_status = 'visible' and hidden_at is null)
    or (moderation_status = 'hidden' and hidden_at is not null)
  )
);

create index comments_discussion_newest_idx
  on public.comments (discussion_id, created_at desc, id desc);

create table public.comment_reports (
  id uuid primary key default extensions.gen_random_uuid(),
  comment_id uuid not null references public.comments(id) on delete restrict,
  reason text not null check (reason in ('spam', 'harassment', 'hate', 'sexual', 'violence', 'other')),
  detail text check (detail is null or char_length(detail) between 1 and 500),
  state text not null default 'open' check (state in ('open', 'reviewed', 'dismissed', 'actioned')),
  reporter_fingerprint bytea,
  fingerprint_expires_at timestamptz,
  reported_on date not null default (timezone('UTC', now())::date),
  created_at timestamptz not null default now()
);

create unique index comment_reports_daily_reporter_idx
  on public.comment_reports (comment_id, reporter_fingerprint, reported_on)
  where reporter_fingerprint is not null;

create index comment_reports_queue_idx
  on public.comment_reports (state, created_at asc);

create table public.comment_moderation_events (
  id uuid primary key default extensions.gen_random_uuid(),
  comment_id uuid not null references public.comments(id) on delete restrict,
  action text not null check (action in ('hide', 'restore')),
  reason text not null check (char_length(reason) between 1 and 500),
  operator_identity text not null check (char_length(operator_identity) between 1 and 200),
  created_at timestamptz not null default now()
);

create table public.discussion_moderation_events (
  id uuid primary key default extensions.gen_random_uuid(),
  discussion_id uuid not null references public.discussions(id) on delete restrict,
  from_lifecycle text not null check (from_lifecycle in ('active', 'hidden', 'removed')),
  to_lifecycle text not null check (to_lifecycle in ('active', 'hidden', 'removed')),
  reason text not null check (char_length(reason) between 1 and 500),
  operator_identity text not null check (char_length(operator_identity) between 1 and 200),
  created_at timestamptz not null default now(),
  check (from_lifecycle <> to_lifecycle)
);

create table public.abuse_events (
  id bigint generated always as identity primary key,
  fingerprint bytea not null,
  action_kind text not null check (action_kind in ('discussion', 'comment', 'report')),
  discussion_id uuid references public.discussions(id) on delete restrict,
  content_fingerprint bytea,
  time_bucket timestamptz not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index abuse_events_window_idx
  on public.abuse_events (fingerprint, action_kind, created_at desc);
create index abuse_events_expiry_idx
  on public.abuse_events (expires_at);

comment on table public.discussions is 'Canonical independent discussion identity for external media.';
comment on table public.abuse_events is 'Pseudonymous, expiring abuse-control events. Never stores raw IP addresses.';

alter table public.discussions enable row level security;
alter table public.discussion_activation_state enable row level security;
alter table public.comments enable row level security;
alter table public.comment_reports enable row level security;
alter table public.comment_moderation_events enable row level security;
alter table public.discussion_moderation_events enable row level security;
alter table public.abuse_events enable row level security;

revoke all on all tables in schema public from anon, authenticated;
