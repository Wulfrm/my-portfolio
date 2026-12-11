import {
  isAuthConfigured,
  isGitHubConfigured,
  verifySession,
} from '../_lib/auth.js';

export async function GET(request) {
  try {
    const session = verifySession(request);
    return Response.json(
      {
        authenticated: Boolean(session),
        user: session?.sub || null,
        configured: isAuthConfigured(),
        githubConfigured: isGitHubConfigured(),
        repo:
          process.env.GITHUB_OWNER && process.env.GITHUB_REPO
            ? `${process.env.GITHUB_OWNER}/${process.env.GITHUB_REPO}`
            : 'Wulfrm/my-portfolio',
      },
      {
        status: 200,
        headers: { 'Cache-Control': 'no-store' },
      }
    );
  } catch (err) {
    console.error('[ground-control] session check error:', err);
    return Response.json({ authenticated: false, configured: false }, { status: 500 });
  }
}
