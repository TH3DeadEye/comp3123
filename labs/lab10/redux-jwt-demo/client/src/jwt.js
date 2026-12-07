// Helpers for looking inside a JWT in the browser.
// A JWT is three base64url parts joined by dots: header.payload.signature.
// Decoding is NOT verifying: anyone can read the payload, and only the
// server (which holds the secret) can tell whether the signature is genuine.

function base64urlDecode(part) {
  const padded = part.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (part.length % 4)) % 4);
  return new TextDecoder().decode(Uint8Array.from(atob(padded), (c) => c.charCodeAt(0)));
}

function base64urlEncode(text) {
  const binary = String.fromCharCode(...new TextEncoder().encode(text));
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodeJwt(token) {
  const parts = typeof token === 'string' ? token.split('.') : [];
  if (parts.length !== 3) return null;
  try {
    return {
      header: JSON.parse(base64urlDecode(parts[0])),
      payload: JSON.parse(base64urlDecode(parts[1])),
      signature: parts[2],
      parts,
    };
  } catch {
    return null;
  }
}

export function isExpired(payload, nowMs = Date.now()) {
  return typeof payload?.exp === 'number' && payload.exp * 1000 <= nowMs;
}

// Builds a forged token: edits the payload but keeps the original signature.
// The server should reject it because the signature no longer matches.
export function tamperToken(token) {
  const decoded = decodeJwt(token);
  if (!decoded) return token;
  const forgedPayload = base64urlEncode(
    JSON.stringify({ ...decoded.payload, role: 'admin', forged: true }),
  );
  return `${decoded.parts[0]}.${forgedPayload}.${decoded.parts[2]}`;
}
