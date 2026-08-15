export interface ParsedXUrl {
  statusId: string;
  username: string | null;
  canonicalUrl: string;
}

/**
 * Parse x.com / twitter.com status URLs (incl. mobile, with_replies, query).
 */
export function parseXStatusUrl(raw: string): ParsedXUrl | null {
  let input = raw.trim();
  if (!input) return null;
  if (!/^https?:\/\//i.test(input)) input = `https://${input}`;

  let url: URL;
  try {
    url = new URL(input);
  } catch {
    return null;
  }

  const host = url.hostname.replace(/^www\./i, "").toLowerCase();
  if (
    !["x.com", "twitter.com", "mobile.twitter.com", "mobile.x.com"].includes(
      host,
    )
  ) {
    return null;
  }

  // /{user}/status/{id} or /i/status/{id}
  const m = url.pathname.match(
    /\/(?:i|[^/]+)\/status(?:es)?\/(\d{1,25})(?:\/|$)/i,
  );
  if (!m?.[1]) return null;

  const statusId = m[1];
  let username: string | null = null;
  const userMatch = url.pathname.match(/^\/([^/]+)\/status/i);
  if (userMatch?.[1] && userMatch[1].toLowerCase() !== "i") {
    username = userMatch[1];
  }

  const canonicalUrl = username
    ? `https://x.com/${username}/status/${statusId}`
    : `https://x.com/i/status/${statusId}`;

  return { statusId, username, canonicalUrl };
}
