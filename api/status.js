import {
  GITHUB_REPO_OWNER,
  GITHUB_REPO_NAME,
  GITHUB_BRANCH,
  applyCors,
  resolveWriteGitHubToken
} from './_auth.js';

export default async function handler(req, res) {
  applyCors(req, res, 'GET, OPTIONS');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // Hanya verifikasi token yang dikirim klien (atau admin secret valid) — jangan bocorkan token/username server ke publik!
  const token = resolveWriteGitHubToken(req);

  let isConnected = false;
  let username = null;
  let repoWriteAccess = false;

  if (token) {
    try {
      const userRes = await fetch('https://api.github.com/user', {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/vnd.github+json',
          'User-Agent': 'HamasaPict-VercelAdmin'
        }
      });
      if (userRes.ok) {
        const userData = await userRes.json();
        isConnected = true;
        username = userData.login;
        repoWriteAccess = true;
      }
    } catch {}
  }

  return res.status(200).json({
    success: true,
    platform: 'vercel',
    repo: `${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}`,
    branch: GITHUB_BRANCH,
    isConnected,
    username,
    repoWriteAccess
  });
}
