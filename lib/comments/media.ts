const GIPHY_HOST = /^(?:i|media\d*)\.giphy\.com$/i;
const TENOR_HOST = /^(?:media|c)\.tenor\.com$/i;

export function normalizeGifUrl(input: string): string | null {
  const value = input.trim();
  if (!value) return null;

  try {
    const url = new URL(value);
    const supportedHost = GIPHY_HOST.test(url.hostname) || TENOR_HOST.test(url.hostname);
    if (
      url.protocol !== "https:"
      || url.username
      || url.password
      || url.port
      || !supportedHost
      || !url.pathname.toLowerCase().endsWith(".gif")
    ) return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function isStickerOnly(value: string): boolean {
  const text = value.trim();
  const pictographs = text.match(/\p{Extended_Pictographic}/gu) ?? [];
  return pictographs.length >= 1
    && pictographs.length <= 3
    && /^[\p{Extended_Pictographic}\p{Emoji_Modifier}\uFE0F\u200D\s]+$/u.test(text);
}

export function parseCommentContent(body: string): {
  text: string;
  gifUrl: string | null;
  stickerOnly: boolean;
} {
  let gifUrl: string | null = null;
  const textLines: string[] = [];

  for (const line of body.split("\n")) {
    const candidate: string | null = gifUrl ? null : normalizeGifUrl(line);
    if (candidate) gifUrl = candidate;
    else textLines.push(line);
  }

  const text = textLines.join("\n").trim();
  return { text, gifUrl, stickerOnly: Boolean(text) && !gifUrl && isStickerOnly(text) };
}
