export type Comment = {
  id: string;
  discussionId: string;
  name: string | null;
  body: string;
  createdAt: string;
};

export type CommentPage = {
  items: Comment[];
  nextCursor: string | null;
  total: number;
};

export type ReportReason = "spam" | "harassment" | "hate" | "sexual" | "violence" | "other";
