/**
 * SHA-256 hashing via Web Crypto API.
 */
export async function sha256(text) {
  const encoded = new TextEncoder().encode(text);
  const hashBuffer = await crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function verifyAdminPassword(password, expectedHash) {
  const hash = await sha256(password);
  return hash === expectedHash;
}
