import { assertSupabaseResult, run, supabaseClient } from "./shared.mjs";

await run(async () => {
  const { data, error } = await supabaseClient().rpc("cleanup_expired_moderation_data");
  assertSupabaseResult(error);
  console.log(JSON.stringify(data));
});
