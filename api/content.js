import fs from 'node:fs/promises';
import path from 'node:path';
import { isGitHubConfigured, verifySession } from './_lib/auth.js';

const CONTENT_PATH = 'data/content.json';

function githubHeaders() {
  return {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'takeoff-ground-control',
  };
}

function githubContentsUrl() {
  const owner = process.env.GITHUB_OWNER || 'Wulfrm';
  const repo = process.env.GITHUB_REPO || 'my-portfolio';
  return `https://api.github.com/repos/${owner}/${repo}/contents/${CONTENT_PATH}`;
}

async function readLocalFallback() {
  const fullPath = path.join(process.cwd(), CONTENT_PATH);
  const raw = await fs.readFile(fullPath, 'utf8');
  return JSON.parse(raw);
}

function validateContent(data) {
  if (!data || typeof data !== 'object') return 'Payload must be a JSON object.';
  const required = ['hero', 'profile', 'missions', 'envelope', 'downlink'];
  for (const key of required) {
    if (!data[key] || typeof data[key] !== 'object') {
      return `Missing required section: "${key}".`;
    }
  }
  return null;
}

export async function GET() {
  try {
    if (isGitHubConfigured()) {
      const branch = process.env.GITHUB_BRANCH || 'main';
      const res = await fetch(`${githubContentsUrl()}?ref=${encodeURIComponent(branch)}`, {
        headers: githubHeaders(),
        cache: 'no-store',
      });
      if (res.ok) {
        const file = await res.json();
        const decoded = Buffer.from(file.content || '', 'base64').toString('utf8');
        const content = JSON.parse(decoded);
        return Response.json(
          { content, source: 'github', sha: file.sha },
          { status: 200, headers: { 'Cache-Control': 'no-store' } }
        );
      }
      console.error('[ground-control] GitHub GET failed, falling back to bundled JSON:', res.status);
    }

    const content = await readLocalFallback();
    return Response.json(
      { content, source: 'bundled', sha: null },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    console.error('[ground-control] GET /api/content error:', err);
    return Response.json({ error: 'Unable to load portfolio content.' }, { status: 500 });
  }
}

export async function PUT(request) {
  try {
    const session = verifySession(request);
    if (!session) {
      return Response.json({ error: 'Unauthorized. Sign in to Ground Control.' }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    const content = body?.content;
    const commitMessage =
      typeof body?.message === 'string' && body.message.trim()
        ? body.message.trim().slice(0, 120)
        : 'Ground Control: update portfolio content';

    const validationError = validateContent(content);
    if (validationError) {
      return Response.json({ error: validationError }, { status: 400 });
    }

    if (!isGitHubConfigured()) {
      return Response.json(
        {
          error:
            'GitHub sync is not configured. Set GITHUB_TOKEN, GITHUB_OWNER, and GITHUB_REPO in Vercel Environment Variables.',
        },
        { status: 503 }
      );
    }

    const branch = process.env.GITHUB_BRANCH || 'main';
    const url = githubContentsUrl();

    // 1. Fetch current SHA so GitHub Contents API updates cleanly without conflicts
    const currentRes = await fetch(`${url}?ref=${encodeURIComponent(branch)}`, {
      headers: githubHeaders(),
      cache: 'no-store',
    });

    let currentSha;
    if (currentRes.ok) {
      const currentData = await currentRes.json();
      currentSha = currentData.sha;
    } else if (currentRes.status !== 404) {
      const detail = await currentRes.text();
      console.error('[ground-control] GitHub SHA fetch failed:', currentRes.status, detail);
      return Response.json({ error: `GitHub read error (${currentRes.status}).` }, { status: 502 });
    }

    // 2. Commit updated content.json to GitHub
    const serialized = `${JSON.stringify(content, null, 2)}\n`;
    const putPayload = {
      message: commitMessage,
      content: Buffer.from(serialized, 'utf8').toString('base64'),
      branch,
      ...(currentSha ? { sha: currentSha } : {}),
    };

    const putRes = await fetch(url, {
      method: 'PUT',
      headers: {
        ...githubHeaders(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(putPayload),
    });

    if (!putRes.ok) {
      const detail = await putRes.text();
      console.error('[ground-control] GitHub PUT failed:', putRes.status, detail);
      return Response.json(
        { error: `GitHub commit failed (${putRes.status}). Check token permissions.` },
        { status: 502 }
      );
    }

    const result = await putRes.json();
    return Response.json(
      {
        ok: true,
        commitSha: result.commit?.sha || null,
        commitUrl: result.commit?.html_url || null,
        fileSha: result.content?.sha || null,
      },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    console.error('[ground-control] PUT /api/content error:', err);
    return Response.json({ error: 'Failed to transmit updates to GitHub.' }, { status: 500 });
  }
}
