import path from 'node:path';
import { isGitHubConfigured, verifySession } from './_lib/auth.js';

const ALLOWED_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.glb', '.gltf']);
const MAX_BYTES = 3 * 1024 * 1024; // 3 MB decoded limit (safely under Vercel 4.5 MB payload cap)

function githubHeaders() {
  return {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'takeoff-ground-control',
  };
}

function githubFileUrl(repoPath) {
  const owner = process.env.GITHUB_OWNER || 'Wulfrm';
  const repo = process.env.GITHUB_REPO || 'my-portfolio';
  return `https://api.github.com/repos/${owner}/${repo}/contents/${repoPath}`;
}

function sanitizeFilename(rawName) {
  const base = path.basename(String(rawName || 'asset')).trim();
  const ext = path.extname(base).toLowerCase();
  if (!ALLOWED_EXTS.has(ext)) {
    return { error: `Unsupported file type "${ext || 'unknown'}". Allowed: .glb, .gltf, .png, .jpg, .jpeg, .webp.` };
  }
  const stem = path
    .basename(base, ext)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'highlight';
  return { ext, stem };
}

export async function POST(request) {
  try {
    const session = verifySession(request);
    if (!session) {
      return Response.json({ error: 'Unauthorized. Sign in to Ground Control.' }, { status: 401 });
    }

    if (!isGitHubConfigured()) {
      return Response.json(
        { error: 'GitHub sync is not configured. Set GITHUB_TOKEN, GITHUB_OWNER, and GITHUB_REPO in Vercel.' },
        { status: 503 }
      );
    }

    const body = await request.json().catch(() => null);
    const filename = body?.filename;
    const rawBase64 = typeof body?.contentBase64 === 'string' ? body.contentBase64.trim() : '';

    if (!filename || !rawBase64) {
      return Response.json({ error: 'Missing filename or file payload.' }, { status: 400 });
    }

    const clean = sanitizeFilename(filename);
    if (clean.error) {
      return Response.json({ error: clean.error }, { status: 400 });
    }

    // Strip optional data URL prefix if client sent one
    const base64Data = rawBase64.replace(/^data:[^;]+;base64,/, '').replace(/\s+/g, '');
    const buffer = Buffer.from(base64Data, 'base64');

    if (!buffer.length) {
      return Response.json({ error: 'Uploaded file appears empty.' }, { status: 400 });
    }
    if (buffer.length > MAX_BYTES) {
      return Response.json(
        { error: `File is ${(buffer.length / (1024 * 1024)).toFixed(2)} MB. Max upload size is 3.00 MB.` },
        { status: 413 }
      );
    }

    const timestamp = Date.now().toString(36);
    const repoPath = `assets/uploads/${timestamp}-${clean.stem}${clean.ext}`;
    const branch = process.env.GITHUB_BRANCH || 'main';
    const url = githubFileUrl(repoPath);

    // Check existing SHA in the rare case of a path collision
    let currentSha;
    const currentRes = await fetch(`${url}?ref=${encodeURIComponent(branch)}`, {
      headers: githubHeaders(),
      cache: 'no-store',
    });
    if (currentRes.ok) {
      const existing = await currentRes.json();
      currentSha = existing.sha;
    } else if (currentRes.status !== 404) {
      console.error('[ground-control] Upload SHA lookup error:', currentRes.status);
    }

    const putRes = await fetch(url, {
      method: 'PUT',
      headers: {
        ...githubHeaders(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message: `Ground Control: upload ${clean.stem}${clean.ext}`,
        content: buffer.toString('base64'),
        branch,
        ...(currentSha ? { sha: currentSha } : {}),
      }),
    });

    if (!putRes.ok) {
      const detail = await putRes.text();
      console.error('[ground-control] GitHub upload PUT failed:', putRes.status, detail);
      return Response.json({ error: `GitHub upload failed (${putRes.status}).` }, { status: 502 });
    }

    return Response.json(
      {
        ok: true,
        path: repoPath,
        url: `/${repoPath}`,
        bytes: buffer.length,
      },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    console.error('[ground-control] POST /api/upload error:', err);
    return Response.json({ error: 'Unable to upload highlight asset.' }, { status: 500 });
  }
}
