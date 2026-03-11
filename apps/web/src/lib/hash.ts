export async function hashPassword(pwd: string, secret?: string) {
  const encoder = new TextEncoder();
  const data = encoder.encode(pwd + (secret || 'fallback-salt'));
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

export async function verifyPassword(pwd: string, storedHash: string, secret?: string) {
  const currentHash = await hashPassword(pwd, secret);
  return currentHash === storedHash;
}
