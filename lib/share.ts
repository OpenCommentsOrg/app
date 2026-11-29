export type ShareResult = "shared" | "copied" | "cancelled" | "manual";

export async function shareDiscussion(url: string): Promise<ShareResult> {
  if (typeof navigator.share === "function") {
    try {
      await navigator.share({ title: "Join the conversation on imustcomment", url });
      return "shared";
    } catch (cause) {
      if (cause instanceof Error && cause.name === "AbortError") return "cancelled";
    }
  }
  try {
    if (!navigator.clipboard?.writeText) return "manual";
    await navigator.clipboard.writeText(url);
    return "copied";
  } catch {
    return "manual";
  }
}
