import { assertSupabaseResult, isUuid, operatorIdentity, requiredFlag, run, supabaseClient } from "./shared.mjs";

await run(async () => {
  const id = requiredFlag("id");
  const action = requiredFlag("action");
  const reason = requiredFlag("reason");
  if (!isUuid(id)) throw new Error("--id must be a UUID");
  if (!["hide", "restore"].includes(action)) throw new Error("--action must be hide or restore");
  const { data: eventId, error } = await supabaseClient().rpc("moderate_comment", {
    p_comment_id: id, p_action: action, p_reason: reason, p_operator_identity: operatorIdentity()
  });
  assertSupabaseResult(error);
  console.log(JSON.stringify({ commentId: id, action, eventId }));
});
