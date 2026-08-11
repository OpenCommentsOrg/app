import { assertSupabaseResult, isUuid, operatorIdentity, requiredFlag, run, supabaseClient } from "./shared.mjs";

await run(async () => {
  const id = requiredFlag("id");
  const action = requiredFlag("action");
  const reason = requiredFlag("reason");
  if (!isUuid(id)) throw new Error("--id must be a UUID");
  if (!["reviewed", "dismissed", "actioned"].includes(action)) throw new Error("--action must be reviewed, dismissed, or actioned");
  const { data: eventId, error } = await supabaseClient().rpc("moderate_report", {
    p_report_id: id, p_action: action, p_reason: reason, p_operator_identity: operatorIdentity()
  });
  assertSupabaseResult(error);
  console.log(JSON.stringify({ reportId: id, action, eventId }));
});
