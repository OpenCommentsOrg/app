import "server-only";
import { createHash } from "node:crypto";
import { DomainError } from "@/lib/domain/errors";
import type { AbuseIdentity } from "@/lib/abuse/identity";
import { supabase } from "@/lib/supabase/service";
import { decodeCommentCursor, encodeCommentCursor } from "./cursor";
import type { Comment, CommentPage, ReportReason } from "./types";
import { commentExcerpt } from "./excerpt";

type CommentRow = {
  id: string;
  discussion_id: string;
  name: string | null;
  body: string;
  created_at: string;
  parent_comment_id: string | null;
};

function mapComment(row: CommentRow): Comment {
  return {
    id: row.id,
    discussionId: row.discussion_id,
    name: row.name,
    body: row.body,
    createdAt: new Date(row.created_at).toISOString(),
    parentCommentId: row.parent_comment_id ?? null,
    parentComment: null
  };
}

async function withParentContext(discussionId: string, rows: CommentRow[]): Promise<Comment[]> {
  const comments = rows.map(mapComment);
  const parentIds = [...new Set(comments.flatMap((comment) => comment.parentCommentId ? [comment.parentCommentId] : []))];
  if (!parentIds.length) return comments;
  // Fetch independently of pagination, and never include a moderated parent's text.
  const { data, error } = await supabase.getAdminClient().from("comments")
    .select("id, name, body")
    .eq("discussion_id", discussionId)
    .eq("moderation_status", "visible")
    .in("id", parentIds);
  if (error) throw new DomainError("INTERNAL_ERROR", 503, { cause: error });
  const parents = new Map((data as Pick<CommentRow, "id" | "name" | "body">[]).map((parent) => [parent.id, parent]));
  return comments.map((comment) => {
    const parent = comment.parentCommentId ? parents.get(comment.parentCommentId) : null;
    return { ...comment, parentComment: parent ? { id: parent.id, name: parent.name, excerpt: commentExcerpt(parent.body) } : null };
  });
}

export async function listVisibleComments(
  discussionId: string,
  options: { cursor?: string | null; limit?: number } = {}
): Promise<CommentPage> {
  const cursor = decodeCommentCursor(options.cursor);
  const limit = Math.min(Math.max(options.limit ?? 50, 1), 100);
  const client = supabase.getAdminClient();
  let query = client
    .from("comments")
    .select("id, discussion_id, name, body, created_at, parent_comment_id")
    .eq("discussion_id", discussionId)
    .eq("moderation_status", "visible")
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(limit + 1);
  if (cursor) {
    query = query.or(
      `created_at.lt.${cursor.createdAt},and(created_at.eq.${cursor.createdAt},id.lt.${cursor.id})`
    );
  }
  const [{ data, error }, { count, error: countError }] = await Promise.all([
    query,
    client
      .from("comments")
      .select("id", { count: "exact", head: true })
      .eq("discussion_id", discussionId)
      .eq("moderation_status", "visible")
  ]);
  if (error || countError) {
    throw new DomainError("INTERNAL_ERROR", 503, { cause: error ?? countError });
  }
  const rows = data as CommentRow[];
  const hasMore = rows.length > limit;
  const pageRows = rows.slice(0, limit);
  const last = pageRows.at(-1);
  return {
    items: await withParentContext(discussionId, pageRows),
    total: count ?? 0,
    nextCursor: hasMore && last
      ? encodeCommentCursor({ createdAt: new Date(last.created_at).toISOString(), id: last.id })
      : null
  };
}

export async function createComment(input: {
  discussionId: string;
  submissionId: string;
  name: string | null;
  body: string;
  parentCommentId?: string | null;
  identity: AbuseIdentity;
}): Promise<{ comment: Comment; created: boolean }> {
  const contentFingerprint = createHash("sha256").update(`${input.name ?? ""}\0${input.body}`).digest("hex");
  const aliasHex = input.identity.fingerprintAliases.map((value) => value.toString("hex"));
  const { data, error } = await supabase.getAdminClient().rpc("create_public_comment", {
    p_discussion_id: input.discussionId,
    p_submission_id: input.submissionId,
    p_name: input.name,
    p_body: input.body,
    p_current_fingerprint_hex: input.identity.currentFingerprint.toString("hex"),
    p_fingerprint_aliases_hex: aliasHex,
    p_participant_digest_hex: input.identity.participantDigest.toString("hex"),
    p_content_fingerprint_hex: contentFingerprint,
    p_parent_comment_id: input.parentCommentId ?? null
  });
  if (error) throw new DomainError("INTERNAL_ERROR", 503, { cause: error });
  const result = (data as Array<CommentRow & { result_status: string; was_created: boolean }> | null)?.[0];
  if (!result) throw new DomainError("INTERNAL_ERROR", 503);
  if (result.result_status === "idempotency_conflict") throw new DomainError("IDEMPOTENCY_CONFLICT", 409);
  if (result.result_status === "discussion_not_found") throw new DomainError("DISCUSSION_NOT_FOUND", 404);
  if (result.result_status === "reply_unavailable") throw new DomainError("REPLY_UNAVAILABLE", 409);
  if (result.result_status === "rate_limited") {
    throw new DomainError("RATE_LIMITED", 429, { retryAfterSeconds: 600 });
  }
  if (result.result_status === "duplicate_comment") throw new DomainError("DUPLICATE_COMMENT", 409);
  if (result.result_status !== "ok") throw new DomainError("INTERNAL_ERROR", 503);
  const [comment] = await withParentContext(input.discussionId, [result]);
  return { comment, created: result.was_created };
}

export async function createReport(input: {
  commentId: string;
  reason: ReportReason;
  detail: string | null;
  identity: AbuseIdentity;
}): Promise<void> {
  const { data, error } = await supabase.getAdminClient().rpc("create_public_report", {
    p_comment_id: input.commentId,
    p_reason: input.reason,
    p_detail: input.detail,
    p_current_fingerprint_hex: input.identity.currentFingerprint.toString("hex"),
    p_fingerprint_aliases_hex: input.identity.fingerprintAliases.map((value) => value.toString("hex"))
  });
  if (error) throw new DomainError("INTERNAL_ERROR", 503, { cause: error });
  if (data === "rate_limited") {
    throw new DomainError("RATE_LIMITED", 429, { retryAfterSeconds: 3600 });
  }
}
