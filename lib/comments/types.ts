export type Comment = {
  id: string;
  discussionId: string;
  name: string | null;
  body: string;
  createdAt: string;
  parentCommentId: string | null;
  parentComment: { id: string; name: string | null; excerpt: string } | null;
};

export type CommentPage = {
  items: Comment[];
  nextCursor: string | null;
  total: number;
};

export type ReportReason = "spam" | "harassment" | "hate" | "sexual" | "violence" | "other";
