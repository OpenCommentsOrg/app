import { z } from "zod";

const forbiddenControls = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/u;
const urlPattern = /https?:\/\/\S+/giu;

export function unicodeLength(value: string): number {
  return [...value].length;
}

function normalizeText(value: string): string {
  return value.normalize("NFC").trim();
}

export function normalizeCommentInput(input: { name?: string; body: string; website?: string }) {
  const name = normalizeText(input.name ?? "");
  const body = normalizeText(input.body);
  const website = normalizeText(input.website ?? "");

  if (website || !body || unicodeLength(body) > 500 || unicodeLength(name) > 50) return null;
  if (forbiddenControls.test(body) || forbiddenControls.test(name)) return null;
  if ((body.match(urlPattern) ?? []).length > 3) return null;

  return { name: name || null, body };
}

export const commentRequestSchema = z.object({
  name: z.string().optional(),
  body: z.string(),
  parentCommentId: z.uuid().nullable().optional(),
  website: z.string().optional()
}).strict();

export const reportRequestSchema = z.object({
  reason: z.enum(["spam", "harassment", "hate", "sexual", "violence", "other"]),
  detail: z.string().optional()
}).strict();

export function normalizeReportDetail(value?: string): string | null | undefined {
  if (value === undefined) return null;
  const detail = normalizeText(value);
  if (!detail) return null;
  if (unicodeLength(detail) > 500 || forbiddenControls.test(detail)) return undefined;
  return detail;
}
