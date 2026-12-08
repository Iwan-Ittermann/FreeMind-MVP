export const DEFAULT_PDS_HOST = "https://pds.freemind.chat";
export const TEST_EVENT_SLUG = "atproto-test";

export type PdsDescription = {
  availableUserDomains?: string[];
};

export function normalizePdsHost(value: string): string {
  const url = new URL(value);
  if (url.protocol !== "https:" || url.username || url.password || url.pathname !== "/" || url.search || url.hash) {
    throw new Error("invalid_pds_host");
  }
  return url.origin;
}

export function randomToken(bytes = 24): string {
  const data = new Uint8Array(bytes);
  crypto.getRandomValues(data);
  return Array.from(data, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function testAccountInput(description: PdsDescription, token: string, password: string) {
  const domain = description.availableUserDomains?.find((entry) => /^\.[a-z0-9.-]+$/i.test(entry));
  if (!domain) throw new Error("pds_handle_domain_missing");
  return {
    // PDS service handles allow at most 18 characters before the domain.
    handle: `test-${token.slice(0, 12)}${domain}`,
    email: `atproto-test-${token}@accounts.freemind.chat`,
    password,
  };
}

export class PdsRequestError extends Error {
  constructor(readonly operation: string, readonly status: number, readonly code: string) {
    super(`${operation}:${status}:${code}`);
    this.name = "PdsRequestError";
  }
}

export async function pdsRequest<T>(
  host: string,
  operation: string,
  init: RequestInit = {},
): Promise<T> {
  const response = await fetch(`${host}/xrpc/${operation}`, {
    ...init,
    signal: AbortSignal.timeout(15_000),
  });
  const body = await response.json().catch(() => ({})) as { error?: unknown };
  if (!response.ok) {
    const code = typeof body.error === "string" ? body.error.slice(0, 80) : "unknown";
    throw new PdsRequestError(operation, response.status, code);
  }
  return body as T;
}

export function normalizeAdminPassword(value: string): string {
  const trimmed = value.trim();
  const assigned = trimmed.startsWith("PDS_ADMIN_PASSWORD=") ? trimmed.slice("PDS_ADMIN_PASSWORD=".length).trim() : trimmed;
  if (assigned.length >= 2 && ((assigned.startsWith('"') && assigned.endsWith('"')) || (assigned.startsWith("'") && assigned.endsWith("'")))) {
    return assigned.slice(1, -1);
  }
  return assigned;
}

export function adminAuthorization(adminPassword: string): string {
  return `Basic ${btoa(`admin:${normalizeAdminPassword(adminPassword)}`)}`;
}
