import {
  buildSessionCookie,
  createSessionToken,
  isAuthConfigured,
  verifyCredentials,
} from '../_lib/auth.js';

export async function POST(request) {
  try {
    if (!isAuthConfigured()) {
      return Response.json(
        {
          error:
            'Ground Control credentials are not configured yet. Set ADMIN_USERNAME, ADMIN_PASSWORD_HASH, and SESSION_SECRET in Vercel Environment Variables.',
        },
        { status: 503 }
      );
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body.username !== 'string' || typeof body.password !== 'string') {
      return Response.json({ error: 'Username and password are required.' }, { status: 400 });
    }

    const ok = verifyCredentials(body.username, body.password);
    if (!ok) {
      return Response.json({ error: 'Invalid Ground Control credentials.' }, { status: 401 });
    }

    const username = body.username.trim();
    const token = createSessionToken(username);
    const cookie = buildSessionCookie(token, request);

    return Response.json(
      { ok: true, user: username },
      {
        status: 200,
        headers: {
          'Set-Cookie': cookie,
          'Cache-Control': 'no-store',
        },
      }
    );
  } catch (err) {
    console.error('[ground-control] login error:', err);
    return Response.json({ error: 'Authentication service error.' }, { status: 500 });
  }
}
