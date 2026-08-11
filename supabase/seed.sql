insert into public.discussions (
  source_platform,
  external_media_id,
  media_kind,
  normalized_source_url
) values (
  'tiktok',
  '7000000000000000000',
  'video',
  'https://www.tiktok.com/@fixture/video/7000000000000000000'
) on conflict (source_platform, external_media_id) do nothing;

insert into public.discussions (source_platform, external_media_id, media_kind, normalized_source_url, created_at)
values
  ('instagram', 'SeedConversationA', 'reel', 'https://www.instagram.com/reel/SeedConversationA/', now() - interval '2 days'),
  ('tiktok', '7000000000000000001', 'video', 'https://www.tiktok.com/@fixture/video/7000000000000000001', now() - interval '8 days')
on conflict (source_platform, external_media_id) do nothing;

insert into public.comments (discussion_id, submission_id, name, body, created_at)
select d.id, v.submission_id, v.name, v.body, v.created_at
from public.discussions d
join (values
  ('tiktok', '7000000000000000000', '10000000-0000-4000-8000-000000000001'::uuid, 'Mara', 'This is the context the original post missed.', now() - interval '12 minutes'),
  ('tiktok', '7000000000000000000', '10000000-0000-4000-8000-000000000002'::uuid, null, 'The best conversations start when someone says the quiet part clearly.', now() - interval '3 hours'),
  ('instagram', 'SeedConversationA', '10000000-0000-4000-8000-000000000003'::uuid, 'Ife', 'I came for the post and stayed because this thread is more thoughtful than the caption.', now() - interval '2 hours'),
  ('tiktok', '7000000000000000001', '10000000-0000-4000-8000-000000000004'::uuid, 'Noah', 'Still thinking about this a week later.', now() - interval '6 days')
) as v(platform, media_id, submission_id, name, body, created_at)
  on d.source_platform = v.platform and d.external_media_id = v.media_id
on conflict (discussion_id, submission_id) do nothing;

update public.discussions d
set first_comment_at = stats.first_comment_at
from (
  select discussion_id, min(created_at) as first_comment_at from public.comments group by discussion_id
) stats
where d.id = stats.discussion_id and d.first_comment_at is null;
