export function truncateSourceTitle(value: string, maxLength: number): string {
  const normalized = value.trim().replace(/\s+/g, " ");
  const characters = Array.from(normalized);
  if (characters.length <= maxLength) return normalized;

  const visible = characters.slice(0, Math.max(1, maxLength - 3)).join("").trimEnd();
  const lastSpace = visible.lastIndexOf(" ");
  const shortened = lastSpace >= Math.floor(maxLength * 0.6)
    ? visible.slice(0, lastSpace)
    : visible;

  return `${shortened.replace(/[.,;:!?…-]+$/u, "")}...`;
}
