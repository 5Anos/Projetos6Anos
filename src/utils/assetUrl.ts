/**
 * Resolves a public asset path (e.g. "/assets/aistudio/poster.png") against
 * Vite's configured BASE_URL so assets load identically both at "/" (AI Studio /
 * local server) and under any GitHub Pages subpath (e.g. "/repo-name/" or "./").
 */
export function resolvePublicAssetUrl(
  url: string,
  baseUrl?: string
): string {
  if (
    !url ||
    /^https?:\/\//i.test(url) ||
    url.startsWith("data:") ||
    url.startsWith("blob:")
  ) {
    return url;
  }

  const effectiveBase =
    baseUrl ??
    (typeof import.meta !== "undefined" &&
    typeof (import.meta as ImportMeta & { env?: { BASE_URL?: string } }).env
      ?.BASE_URL === "string"
      ? (import.meta as ImportMeta & { env?: { BASE_URL?: string } }).env!
          .BASE_URL!
      : "/");

  const normalizedBase = effectiveBase.endsWith("/")
    ? effectiveBase
    : `${effectiveBase}/`;
  const strippedPath = url.replace(/^\/+/, "");

  return `${normalizedBase}${strippedPath}`;
}
