import { assertSupabaseResult, run, supabaseClient } from "./shared.mjs";

await run(async () => {
  const { data, error } = await supabaseClient()
    .from("comment_reports")
    .select("id, comment_id, reason, state, created_at, comments!inner(discussion_id, body)")
    .in("state", ["open", "reviewed"])
    .order("created_at", { ascending: true })
    .limit(100);
  assertSupabaseResult(error);
  const reports = data.map(({ comments, ...report }) => ({
    ...report,
    discussion_id: comments.discussion_id,
    comment_excerpt: comments.body.slice(0, 120)
  }));
  console.log(JSON.stringify({ reports }, null, 2));
});
