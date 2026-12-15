import {
  GITHUB_REPO_OWNER,
  GITHUB_REPO_NAME,
  GITHUB_BRANCH,
  applyCors
} from './_auth.js';

const MIME_BY_EXT = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif'
};

export default async function handler(req, res) {
  applyCors(req, res, 'GET, OPTIONS');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const rawPath = String(req.query?.path || '').trim();
    if (
      !rawPath.startsWith('/images/') ||
      rawPath.includes('..') ||
      rawPath.includes('//') ||
      rawPath.includes('\\')
    ) {
      return res.status(400).json({ error: 'Path gambar tidak valid.' });
    }

    const extMatch = rawPath.match(/\.([a-zA-Z0-9]+)$/);
    const ext = extMatch ? extMatch[1].toLowerCase() : '';
    const contentType = MIME_BY_EXT[ext];
    if (!contentType || !/^\/images\/[a-zA-Z0-9_/.-]+$/.test(rawPath)) {
      return res.status(400).json({ error: 'Format atau karakter path gambar tidak diizinkan.' });
    }

    const token =
      process.env.GITHUB_TOKEN ||
      req.headers['x-github-token'] ||
      (req.headers.authorization && req.headers.authorization.replace(/^Bearer\s+/i, ''));

    const repoFilePath = `public${rawPath}`
      .split('/')
      .map(seg => encodeURIComponent(seg))
      .join('/');

    const ghUrl = `https://api.github.com/repos/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/contents/${repoFilePath}?ref=${encodeURIComponent(GITHUB_BRANCH)}`;
    const ghHeaders = {
      Accept: 'application/vnd.github.raw+json',
      'User-Agent': 'AlvieroStudio-VercelImageProxy'
    };
    if (token) {
      ghHeaders.Authorization = `Bearer ${token}`;
    }

    const ghRes = await fetch(ghUrl, { headers: ghHeaders, cache: 'no-store' });
    if (!ghRes.ok) {
      res.setHeader('Cache-Control', 'no-store');
      return res.status(ghRes.status === 404 ? 404 : 502).json({
        error: 'Gambar tidak ditemukan di repositori.'
      });
    }

    const arrayBuf = await ghRes.arrayBuffer();
    const buf = Buffer.from(arrayBuf);

    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800');
    return res.status(200).send(buf);
  } catch (err) {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(500).json({ error: err?.message || 'Gagal memuat gambar.' });
  }
}
