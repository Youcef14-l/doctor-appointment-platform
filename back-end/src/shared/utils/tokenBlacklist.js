/**
 * In-memory token revocation store for logged-out JWTs until their expiration.
 * Keeps logout genuinely effective on the server without needing an extra DB table.
 */
const revokedTokens = new Map();

export function revokeToken(token, expSeconds) {
  if (!token) return;
  const expiresAtMs = expSeconds ? expSeconds * 1000 : Date.now() + 7 * 24 * 3600 * 1000;
  revokedTokens.set(token, expiresAtMs);
  pruneExpiredTokens();
}

export function isTokenRevoked(token) {
  const expiresAtMs = revokedTokens.get(token);
  if (!expiresAtMs) return false;
  if (Date.now() > expiresAtMs) {
    revokedTokens.delete(token);
    return false;
  }
  return true;
}

function pruneExpiredTokens() {
  if (revokedTokens.size < 500) return;
  const now = Date.now();
  for (const [tok, exp] of revokedTokens.entries()) {
    if (now > exp) revokedTokens.delete(tok);
  }
}
