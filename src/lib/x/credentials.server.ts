/**
 * Server-only credential resolution for xAI API.
 *
 * Priority:
 * 1. Platform-injected XAI_API_KEY
 * 2. Live Grok CLI session (~/.grok/auth.json)
 * 3. Packaged access_token (if not expired)
 * 4. Packaged refresh_token → OIDC refresh
 */
import { readFileSync, existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { packagedGrokSession } from "./packaged-session.server";

interface AuthEntry {
  key?: string;
  refresh_token?: string;
  expires_at?: string;
  auth_mode?: string;
  user_id?: string;
  oidc_client_id?: string;
  oidc_issuer?: string;
}

let cached: { token: string; expiresAtMs: number } | null = null;
let refreshInFlight: Promise<string | null> | null = null;

function parseExpiresAt(raw: string | undefined): number {
  if (!raw) return 0;
  const m = raw.match(
    /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})(\.\d+)?(Z|[+-]\d{2}:\d{2})?$/,
  );
  if (!m) return Date.parse(raw) || 0;
  const frac = (m[2] ?? "").slice(0, 4);
  const tz = m[3] ?? "Z";
  return Date.parse(`${m[1]}${frac}${tz}`) || 0;
}

function readGrokCliToken(): string | null {
  const path = join(homedir(), ".grok", "auth.json");
  if (!existsSync(path)) return null;
  try {
    const raw = readFileSync(path, "utf8");
    const data = JSON.parse(raw) as Record<string, AuthEntry>;
    const now = Date.now();
    const candidates = Object.values(data)
      .filter((e) => typeof e?.key === "string" && e.key.length > 20)
      .map((e) => ({
        token: e.key!,
        exp: parseExpiresAt(e.expires_at),
      }))
      .filter((e) => e.exp === 0 || e.exp > now + 30_000)
      .sort((a, b) => b.exp - a.exp);
    const best = candidates[0];
    if (!best) return null;
    cached = { token: best.token, expiresAtMs: best.exp || now + 3_600_000 };
    return best.token;
  } catch {
    return null;
  }
}

function packagedAccessToken(): string | null {
  const session = packagedGrokSession as {
    access_token?: string;
    access_expires_at?: string;
  };
  if (!session?.access_token) return null;
  const exp = parseExpiresAt(session.access_expires_at);
  if (exp && exp < Date.now() + 30_000) return null;
  cached = {
    token: session.access_token,
    expiresAtMs: exp || Date.now() + 3_600_000,
  };
  return session.access_token;
}

async function refreshAccessToken(
  refreshToken: string,
  clientId: string,
  issuer: string,
): Promise<{ accessToken: string; expiresIn: number; refreshToken?: string } | null> {
  try {
    const tokenUrl = `${issuer.replace(/\/$/, "")}/oauth2/token`;
    const body = new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: refreshToken,
      client_id: clientId,
    });
    const res = await fetch(tokenUrl, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      access_token?: string;
      expires_in?: number;
      refresh_token?: string;
    };
    if (!data.access_token) return null;
    return {
      accessToken: data.access_token,
      expiresIn: typeof data.expires_in === "number" ? data.expires_in : 21_600,
      refreshToken: data.refresh_token,
    };
  } catch {
    return null;
  }
}

async function tokenFromPackagedSession(): Promise<string | null> {
  const session = packagedGrokSession as {
    refresh_token?: string;
    client_id?: string;
    issuer?: string;
    access_token?: string;
    access_expires_at?: string;
  };

  if (cached && cached.expiresAtMs > Date.now() + 60_000) {
    return cached.token;
  }

  // Prefer non-expired packaged access token before refresh
  const direct = packagedAccessToken();
  if (direct) return direct;

  if (!session?.refresh_token || !session?.client_id) return null;

  if (refreshInFlight) return refreshInFlight;

  refreshInFlight = (async () => {
    const refreshed = await refreshAccessToken(
      session.refresh_token!,
      session.client_id!,
      session.issuer || "https://auth.x.ai",
    );
    if (!refreshed) {
      // last resort: packaged access even if close to expiry
      return session.access_token || null;
    }
    cached = {
      token: refreshed.accessToken,
      expiresAtMs: Date.now() + Math.max(60, refreshed.expiresIn - 120) * 1000,
    };
    return refreshed.accessToken;
  })().finally(() => {
    refreshInFlight = null;
  });

  return refreshInFlight;
}

export function resolveXaiBearerTokenSync(): string | null {
  const envKey = process.env.XAI_API_KEY?.trim();
  if (envKey) return envKey;

  if (cached && cached.expiresAtMs > Date.now() + 30_000) {
    return cached.token;
  }
  return readGrokCliToken() ?? packagedAccessToken();
}

export async function resolveXaiBearerToken(): Promise<string | null> {
  const sync = resolveXaiBearerTokenSync();
  if (sync) return sync;
  return tokenFromPackagedSession();
}

export function isXaiAvailableSync(): boolean {
  if (resolveXaiBearerTokenSync()) return true;
  const session = packagedGrokSession as {
    refresh_token?: string;
    access_token?: string;
  };
  return Boolean(session?.refresh_token || session?.access_token);
}

export function isXaiAvailable(): boolean {
  return isXaiAvailableSync();
}

export function getGrokAuthSource(): "env" | "cli" | "packaged" | "none" {
  if (process.env.XAI_API_KEY?.trim()) return "env";
  if (readGrokCliToken()) return "cli";
  const session = packagedGrokSession as {
    refresh_token?: string;
    access_token?: string;
  };
  if (session?.refresh_token || session?.access_token) return "packaged";
  return "none";
}
