import crypto from 'node:crypto';

export const SESSION_COOKIE_NAME = 'gc_session';
const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours

function timingSafeEqualString(a, b) {
  const bufA = Buffer.from(String(a), 'utf8');
  const bufB = Buffer.from(String(b), 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function isAuthConfigured() {
  return Boolean(
    process.env.ADMIN_USERNAME &&
    process.env.ADMIN_PASSWORD_HASH &&
    process.env.SESSION_SECRET
  );
}

export function isGitHubConfigured() {
  return Boolean(
    process.env.GITHUB_TOKEN &&
    process.env.GITHUB_OWNER &&
    process.env.GITHUB_REPO
  );
}

function cleanEnv(val) {
  if (typeof val !== 'string') return '';
  let s = val.trim();
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    s = s.slice(1, -1).trim();
  }
  return s;
}

export function verifyCredentials(username, password) {
  if (!isAuthConfigured()) return false;
  if (typeof username !== 'string' || typeof password !== 'string') return false;

  const expectedUser = cleanEnv(process.env.ADMIN_USERNAME);
  const storedHash = cleanEnv(process.env.ADMIN_PASSWORD_HASH);
  const parts = storedHash.split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') {
    console.error('[ground-control] ADMIN_PASSWORD_HASH must be in scrypt:<salt>:<hex> format');
    return false;
  }

  const [, salt, expectedKeyHex] = parts;
  const userMatch = timingSafeEqualString(username.trim().toLowerCase(), expectedUser.toLowerCase());

  let derivedHex = '';
  try {
    derivedHex = crypto.scryptSync(password, salt, 64).toString('hex');
  } catch (err) {
    console.error('[ground-control] scrypt verification error:', err);
    return false;
  }

  const passMatch = timingSafeEqualString(derivedHex, expectedKeyHex.toLowerCase());
  if (!userMatch || !passMatch) {
    console.error('[ground-control] credential mismatch:', {
      userMatch,
      passMatch,
      saltLen: salt.length,
      hashLen: expectedKeyHex.length,
    });
  }
  return userMatch && passMatch;
}

function signPayload(payloadB64) {
  return crypto
    .createHmac('sha256', process.env.SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');
}

export function createSessionToken(username) {
  const payload = {
    sub: username,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
    jti: crypto.randomBytes(8).toString('hex'),
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = signPayload(payloadB64);
  return `${payloadB64}.${sig}`;
}

export function parseCookies(cookieHeader) {
  const map = {};
  if (!cookieHeader) return map;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) map[key] = decodeURIComponent(val);
  }
  return map;
}

export function verifySession(request) {
  if (!process.env.SESSION_SECRET) return null;
  const cookies = parseCookies(request.headers.get('cookie'));
  const token = cookies[SESSION_COOKIE_NAME];
  if (!token || !token.includes('.')) return null;

  const [payloadB64, sig] = token.split('.');
  if (!payloadB64 || !sig) return null;

  const expectedSig = signPayload(payloadB64);
  if (!timingSafeEqualString(sig, expectedSig)) return null;

  try {
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

export function buildSessionCookie(token, request) {
  const isHttps =
    Boolean(process.env.VERCEL) ||
    new URL(request.url).protocol === 'https:';
  const attrs = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
    `Max-Age=${SESSION_TTL_SECONDS}`,
  ];
  if (isHttps) attrs.push('Secure');
  return attrs.join('; ');
}

export function buildClearSessionCookie(request) {
  const isHttps =
    Boolean(process.env.VERCEL) ||
    new URL(request.url).protocol === 'https:';
  const attrs = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
    'Max-Age=0',
  ];
  if (isHttps) attrs.push('Secure');
  return attrs.join('; ');
}
