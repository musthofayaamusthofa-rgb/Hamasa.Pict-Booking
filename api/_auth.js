import crypto from 'crypto';

export const GITHUB_REPO_OWNER = 'musthofayaamusthofa-rgb';
export const GITHUB_REPO_NAME = process.env.GITHUB_REPO_NAME || 'Hamasa.Pict-Booking';
export const GITHUB_BRANCH = 'main';

const ALLOWED_UPLOAD_FOLDERS = new Set([
  'packages',
  'backgrounds',
  'promos',
  'banners',
  'albums',
  'gallery',
  'mua',
  'kebaya',
  'frames',
  'reviews',
  'categories',
  'grids',
  'selfstudio',
  'backdrops',
  'team',
  'qris'
]);

const ALLOWED_ORIGIN_PATTERNS = [
  /^https:\/\/hamasapict-booking\.vercel\.app$/i,
  /^https:\/\/hamasa-pict-booking\.vercel\.app$/i,
  /^https:\/\/[a-z0-9.-]*hamasa[a-z0-9.-]*\.vercel\.app$/i,
  /^https:\/\/(www\.)?hamasa[a-z0-9-]*\.[a-z.]+$/i,
  /^http:\/\/localhost(?::\d+)?$/i,
  /^http:\/\/127\.0\.0\.1(?::\d+)?$/i
];

export function isAllowedOrigin(req) {
  const origin = String(req.headers?.origin || '').trim();
  if (!origin || origin === 'null') return true; // Same-origin / sendBeacon / privacy browser
  // 1. Jika host Origin sama persis dengan Host server yang sedang diakses, pasti 100% Same-Origin sah!
  try {
    const originHost = new URL(origin).host.toLowerCase();
    const reqHost = String(req.headers?.['x-forwarded-host'] || req.headers?.host || '')
      .split(',')[0]
      .trim()
      .toLowerCase();
    if (originHost && reqHost && originHost === reqHost) {
      return true;
    }
  } catch {}
  return ALLOWED_ORIGIN_PATTERNS.some((re) => re.test(origin));
}

export function applyCors(req, res, methods = 'GET, POST, OPTIONS') {
  const origin = String(req.headers?.origin || '').trim();
  if (origin && ALLOWED_ORIGIN_PATTERNS.some((re) => re.test(origin))) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  } else if (!origin) {
    // Same-origin requests may omit Origin header; do not reflect arbitrary third-party origins.
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', methods);
  res.setHeader(
    'Access-Control-Allow-Headers',
    'Content-Type, Authorization, If-None-Match, x-github-token, x-admin-secret, x-admin-fresh'
  );
  res.setHeader('Access-Control-Expose-Headers', 'ETag');
  res.setHeader('X-Content-Type-Options', 'nosniff');
}

function timingSafeEqualStr(a, b) {
  const bufA = Buffer.from(String(a || ''), 'utf8');
  const bufB = Buffer.from(String(b || ''), 'utf8');
  if (bufA.length === 0 || bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function isValidAdminSecret(req) {
  const configuredSecret = String(process.env.ADMIN_API_SECRET || '').trim();
  if (!configuredSecret) return false;
  const providedSecret = String(req.headers?.['x-admin-secret'] || '').trim();
  return timingSafeEqualStr(providedSecret, configuredSecret);
}

/**
 * Resolve GitHub token strictly for WRITE operations (POST).
 * NEVER falls back to process.env.GITHUB_TOKEN for anonymous callers.
 * Allowed only if:
 *  1. Caller provides their own explicit GitHub PAT via x-github-token / Bearer Authorization, OR
 *  2. Caller provides valid x-admin-secret matching server ADMIN_API_SECRET (then may use process.env.GITHUB_TOKEN).
 */
export function resolveWriteGitHubToken(req) {
  const explicitToken = String(
    req.headers?.['x-github-token'] ||
      (req.headers?.authorization && req.headers.authorization.replace(/^Bearer\s+/i, '')) ||
      ''
  ).trim();

  if (explicitToken) {
    return explicitToken;
  }

  if (isValidAdminSecret(req) && process.env.GITHUB_TOKEN) {
    return String(process.env.GITHUB_TOKEN).trim();
  }

  return '';
}

/**
 * Sanitize upload subfolder against path traversal and enforce strict whitelist.
 */
export function sanitizeUploadFolder(rawFolder) {
  const cleaned = String(rawFolder || 'packages')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '');

  if (!cleaned || !ALLOWED_UPLOAD_FOLDERS.has(cleaned)) {
    return null;
  }
  return cleaned;
}

export async function getFileSha(filePath, token) {
  try {
    const ghUrl = `https://api.github.com/repos/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/contents/${filePath}?ref=${GITHUB_BRANCH}`;
    const res = await fetch(ghUrl, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'User-Agent': 'HamasaPict-VercelAdmin'
      }
    });
    if (res.ok) {
      const data = await res.json();
      return data.sha;
    }
    return null;
  } catch {
    return null;
  }
}

export async function updateFileOnGitHub(filePath, contentStr, message, token) {
  const sha = await getFileSha(filePath, token);
  const base64Content = Buffer.from(contentStr, 'utf-8').toString('base64');
  const ghUrl = `https://api.github.com/repos/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/contents/${filePath}`;

  const bodyPayload = {
    message,
    content: base64Content,
    branch: GITHUB_BRANCH
  };
  if (sha) {
    bodyPayload.sha = sha;
  }

  const res = await fetch(ghUrl, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
      'User-Agent': 'HamasaPict-VercelAdmin'
    },
    body: JSON.stringify(bodyPayload)
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || `Gagal menyimpan ${filePath} ke GitHub (HTTP ${res.status})`);
  }
  return data;
}

/**
 * Commit multiple files into a single atomic commit via GitHub Git Data API
 * so Vercel only triggers 1 deployment and src/public configs never desync.
 * Falls back cleanly to sequential updateFileOnGitHub if Git Data API fails.
 */
export async function updateMultipleFilesOnGitHub(files, message, token) {
  const baseUrl = `https://api.github.com/repos/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}`;
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'Content-Type': 'application/json',
    'User-Agent': 'HamasaPict-VercelAdmin'
  };

  try {
    // 1. Get latest commit SHA of target branch
    const refRes = await fetch(`${baseUrl}/git/ref/heads/${GITHUB_BRANCH}`, { headers, cache: 'no-store' });
    if (!refRes.ok) throw new Error('ref fetch failed');
    const refData = await refRes.json();
    const headCommitSha = refData?.object?.sha;
    if (!headCommitSha) throw new Error('missing head sha');

    // 2. Get base tree SHA of head commit
    const commitRes = await fetch(`${baseUrl}/git/commits/${headCommitSha}`, { headers, cache: 'no-store' });
    if (!commitRes.ok) throw new Error('commit fetch failed');
    const commitData = await commitRes.json();
    const baseTreeSha = commitData?.tree?.sha;
    if (!baseTreeSha) throw new Error('missing base tree sha');

    // 3. Create blob(s) — deduplicate identical content to save API calls
    const contentBlobCache = new Map();
    const treeItems = [];
    for (const f of files) {
      let blobSha = contentBlobCache.get(f.content);
      if (!blobSha) {
        const blobRes = await fetch(`${baseUrl}/git/blobs`, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            content: Buffer.from(f.content, 'utf-8').toString('base64'),
            encoding: 'base64'
          })
        });
        if (!blobRes.ok) throw new Error('blob create failed');
        const blobData = await blobRes.json();
        blobSha = blobData.sha;
        contentBlobCache.set(f.content, blobSha);
      }
      treeItems.push({
        path: f.path,
        mode: '100644',
        type: 'blob',
        sha: blobSha
      });
    }

    // 4. Create new tree
    const treeRes = await fetch(`${baseUrl}/git/trees`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ base_tree: baseTreeSha, tree: treeItems })
    });
    if (!treeRes.ok) throw new Error('tree create failed');
    const treeData = await treeRes.json();

    // 5. Create single atomic commit
    const newCommitRes = await fetch(`${baseUrl}/git/commits`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        message,
        tree: treeData.sha,
        parents: [headCommitSha]
      })
    });
    if (!newCommitRes.ok) throw new Error('commit create failed');
    const newCommitData = await newCommitRes.json();

    // 6. Fast-forward branch ref
    const patchRes = await fetch(`${baseUrl}/git/refs/heads/${GITHUB_BRANCH}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ sha: newCommitData.sha, force: false })
    });
    if (!patchRes.ok) throw new Error('ref patch failed');

    return { sha: newCommitData.sha, atomic: true };
  } catch {
    // Fallback aman ke update sequential jika terjadi konflik/race condition
    let lastData = null;
    for (const f of files) {
      lastData = await updateFileOnGitHub(f.path, f.content, message, token);
    }
    return { sha: lastData?.commit?.sha || '', atomic: false };
  }
}
