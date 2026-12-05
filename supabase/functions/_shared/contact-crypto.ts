// Contact channels hang on the person's master key (the passphrase), never on
// an event identity. The key is stored only as an HMAC; addresses only AES-GCM encrypted.
// Both use a server-only key so leaked rows alone cannot be reversed or linked.
const SECRET = Deno.env.get("CONTACT_CHANNEL_KEY") ?? Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const enc = new TextEncoder();

async function hmacKey(label: string) {
  return crypto.subtle.importKey("raw", enc.encode(`${label}:${SECRET}`), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
}

function b64(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function unb64(s: string): Uint8Array {
  const pad = s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4);
  return Uint8Array.from(atob(pad), (c) => c.charCodeAt(0));
}

export async function hmac(label: string, value: string): Promise<string> {
  return b64(await crypto.subtle.sign("HMAC", await hmacKey(label), enc.encode(value)));
}

export const masterKeyHash = (passphrase: string) => hmac("master", passphrase.trim().toLowerCase());
export const addressHash = (kind: string, address: string) => hmac(`addr:${kind}`, address.trim().toLowerCase());
export const tokenHash = (token: string) => hmac("token", token);

async function aesKey() {
  const raw = await crypto.subtle.digest("SHA-256", enc.encode(`aes:${SECRET}`));
  return crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);
}
export async function encryptAddress(address: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await aesKey(), enc.encode(address));
  return `${b64(iv)}.${b64(ct)}`;
}
export async function decryptAddress(blob: string): Promise<string> {
  const [iv, ct] = blob.split(".");
  const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(iv) }, await aesKey(), unb64(ct));
  return new TextDecoder().decode(pt);
}
export function randomToken(): string {
  return b64(crypto.getRandomValues(new Uint8Array(24)));
}
