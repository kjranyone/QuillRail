const PBKDF2_ITERATIONS = 600000;
const SALT_LENGTH = 16;

function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  const encoder = new TextEncoder();
  const aBytes = encoder.encode(a);
  const bBytes = encoder.encode(b);
  return crypto.subtle.timingSafeEqual(aBytes, bBytes);
}

export async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const salt = crypto.getRandomValues(new Uint8Array(SALT_LENGTH));
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt,
      iterations: PBKDF2_ITERATIONS,
      hash: "SHA-256",
    },
    keyMaterial,
    256,
  );
  const hashArray = Array.from(new Uint8Array(derivedBits));
  const saltB64 = btoa(String.fromCharCode(...salt));
  const hashHex = hashArray
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return `pbkdf2:${saltB64}:${hashHex}`;
}

export async function verifyPassword(
  password: string,
  storedHash: string,
): Promise<boolean> {
  if (storedHash.startsWith("pbkdf2:")) {
    const parts = storedHash.split(":");
    const saltB64 = parts[1];
    const expectedHash = parts[2];
    const salt = Uint8Array.from(atob(saltB64), (c) => c.charCodeAt(0));
    const encoder = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey(
      "raw",
      encoder.encode(password),
      "PBKDF2",
      false,
      ["deriveBits"],
    );
    const derivedBits = await crypto.subtle.deriveBits(
      {
        name: "PBKDF2",
        salt,
        iterations: PBKDF2_ITERATIONS,
        hash: "SHA-256",
      },
      keyMaterial,
      256,
    );
    const hashArray = Array.from(new Uint8Array(derivedBits));
    const hashHex = hashArray
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
    return timingSafeEqualHex(hashHex, expectedHash);
  }

  // Legacy SHA-256 hash: old code hashed password + AUTH_SECRET (fallback salt)
  console.warn(
    "Legacy SHA-256 password hash detected. Password should be re-hashed.",
  );
  const secret = process.env.AUTH_SECRET || "fallback-salt";
  const encoder = new TextEncoder();
  const data = encoder.encode(password + secret);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const currentHash = hashArray
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return timingSafeEqualHex(currentHash, storedHash);
}

export function isLegacyHash(hash: string): boolean {
  return !hash.startsWith("pbkdf2:");
}
