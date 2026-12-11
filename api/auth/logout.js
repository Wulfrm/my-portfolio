import { buildClearSessionCookie } from '../_lib/auth.js';

export async function POST(request) {
  try {
    return Response.json(
      { ok: true },
      {
        status: 200,
        headers: {
          'Set-Cookie': buildClearSessionCookie(request),
          'Cache-Control': 'no-store',
        },
      }
    );
  } catch (err) {
    console.error('[ground-control] logout error:', err);
    return Response.json({ error: 'Logout failed.' }, { status: 500 });
  }
}
