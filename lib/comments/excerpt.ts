import { parseCommentContent } from "./media";

export function commentExcerpt(body: string, limit = 140): string {
  const content = parseCommentContent(body);
  const text = content.text.replace(/\s+/gu, " ").trim() || (content.gifUrl ? "GIF reaction" : "Comment");
  const characters = [...text];
  return characters.length > limit ? `${characters.slice(0, limit).join("")}…` : text;
}
