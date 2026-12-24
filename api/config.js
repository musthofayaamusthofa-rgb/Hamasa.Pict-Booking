import fs from 'fs/promises';
import path from 'path';
import {
  GITHUB_REPO_OWNER,
  GITHUB_REPO_NAME,
  GITHUB_BRANCH,
  applyCors,
  resolveWriteGitHubToken,
  updateMultipleFilesOnGitHub
} from './_auth.js';

function makeWeakEtag(configObj) {
  const stamp = String(configObj?.lastUpdated || '').trim();
  if (!stamp) return '';
  return `W/"cfg-${Buffer.from(stamp, 'utf8').toString('base64url')}"`;
}

async function readLocalBundledConfig() {
  const candidates = [
    path.join(process.cwd(), 'src', 'data', 'studioConfig.json'),
    path.join(process.cwd(), 'public', 'data', 'studioConfig.json')
  ];
  for (const p of candidates) {
    try {
      const raw = await fs.readFile(p, 'utf8');
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.backgrounds)) return parsed;
    } catch {}
  }
  return null;
}

function sendConfigWithEtag(req, res, data, isAdminFresh) {
  const etag = makeWeakEtag(data);
  if (etag) {
    res.setHeader('ETag', etag);
    const inm = String(req.headers?.['if-none-match'] || '').trim();
    if (!isAdminFresh && inm && inm === etag) {
      return res.status(304).end();
    }
  }
  return res.status(200).json({ success: true, data });
}

export default async function handler(req, res) {
  applyCors(req, res, 'GET, POST, OPTIONS');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // 1. GET: Fetch latest config with Vercel Edge CDN Caching for public traffic
  if (req.method === 'GET') {
    try {
      const isAdminFresh =
        req.query?.fresh === '1' ||
        Boolean(req.query?.refresh) ||
        String(req.headers?.['x-admin-fresh'] || '') === '1';

      if (isAdminFresh) {
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      } else {
        // Browser selalu revalidasi (max-age=0); Edge CDN cache singkat 5 detik + SWR 10 detik
        // Perubahan dari Dashboard langsung tampil di seluruh HP/laptop klien dalam ~5 detik
        // sekaligus tetap melindungi limit GitHub API saat promo ramai
        res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=5, stale-while-revalidate=10');
      }

      const token =
        req.headers['x-github-token'] ||
        (req.headers.authorization && req.headers.authorization.replace(/^Bearer\s+/i, '')) ||
        process.env.GITHUB_TOKEN;

      const ghHeaders = {
        Accept: 'application/vnd.github.raw+json',
        'User-Agent': 'HamasaPict-VercelAdmin',
        ...(isAdminFresh ? { 'Cache-Control': 'no-cache', Pragma: 'no-cache' } : {})
      };
      if (token) {
        ghHeaders.Authorization = `Bearer ${token}`;
      }

      // 1A. Jika GITHUB_TOKEN tersedia (kuota 5.000 req/jam) atau mode admin fresh: gunakan GitHub Contents API
      if (token || isAdminFresh) {
        try {
          const ghUrl = `https://api.github.com/repos/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/contents/src/data/studioConfig.json?ref=${GITHUB_BRANCH}`;
          const ghRes = await fetch(ghUrl, { headers: ghHeaders, cache: 'no-store' });
          if (ghRes.ok) {
            const data = await ghRes.json();
            return sendConfigWithEtag(req, res, data, isAdminFresh);
          }
        } catch {}
      }

      // 1B. Tanpa token: langsung ke raw.githubusercontent.com agar TIDAK membakar limit 60 req/jam IP bersama Vercel
      try {
        const rawUrl = `https://raw.githubusercontent.com/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/${GITHUB_BRANCH}/src/data/studioConfig.json${isAdminFresh ? `?t=${Date.now()}` : ''}`;
        const configRes = await fetch(rawUrl, { cache: 'no-store' });
        if (configRes.ok) {
          const data = await configRes.json();
          return sendConfigWithEtag(req, res, data, isAdminFresh);
        }
      } catch {}

      // 1C. Fallback terakhir anti-500: baca file lokal terbundel di deployment Vercel
      const localData = await readLocalBundledConfig();
      if (localData) {
        return sendConfigWithEtag(req, res, localData, isAdminFresh);
      }
      return res.status(500).json({ error: 'Gagal memuat konfigurasi dari GitHub.' });
    } catch (err) {
      return res.status(500).json({ error: err.message });
    }
  }

  // 2. POST: Save config to GitHub repo (STRICT AUTH — never anonymous)
  if (req.method === 'POST') {
    res.setHeader('Cache-Control', 'no-store');
    try {
      const token = resolveWriteGitHubToken(req);

      if (!token) {
        return res.status(401).json({
          error: 'Akses ditolak. Diperlukan Token GitHub Admin atau kunci autentikasi server yang valid.'
        });
      }

      const newConfig = req.body;
      if (!newConfig || !Array.isArray(newConfig.backgrounds) || !Array.isArray(newConfig.timeSlots)) {
        return res.status(400).json({ error: 'Struktur konfigurasi tidak valid.' });
      }

      // Freelance Vendor Hamasa.Pict backend guard: pastikan 1 vendor utama & fitur studio fisik/MUA nonaktif
      if (Array.isArray(newConfig.branches) && newConfig.branches.length > 0) {
        const primary = newConfig.branches.find((b) => b && b.id === 'cabang-1') || newConfig.branches[0];
        newConfig.branches = [
          {
            ...primary,
            id: 'cabang-1',
            whatsappNumber: primary.whatsappNumber || '6289524627688',
            whatsappDisplay: primary.whatsappDisplay || '0895-2462-7688'
          }
        ];
      }
      if (newConfig.landingQuickServices && newConfig.landingQuickServices.visibleCards) {
        newConfig.landingQuickServices.visibleCards.mua = false;
        newConfig.landingQuickServices.visibleCards.selfStudio = false;
      }
      if (newConfig.photoStripConfig && typeof newConfig.photoStripConfig === 'object') {
        newConfig.photoStripConfig.active = false;
      }
      newConfig.muaVendors = [];
      newConfig.kebayaColorCatalog = [];

      newConfig.lastUpdated = new Date().toISOString();
      const contentStr = JSON.stringify(newConfig, null, 2);
      const commitMsg = `Update studioConfig.json via Hamasa.Pict Cloud Dashboard [${new Date().toLocaleTimeString('id-ID')}]`;

      await updateMultipleFilesOnGitHub(
        [
          { path: 'src/data/studioConfig.json', content: contentStr },
          { path: 'public/data/studioConfig.json', content: contentStr }
        ],
        commitMsg,
        token
      );

      return res.status(200).json({
        success: true,
        message: 'Konfigurasi studio berhasil disimpan langsung ke GitHub! Vercel otomatis memperbarui web dalam ~30-60 detik.',
        lastUpdated: newConfig.lastUpdated
      });
    } catch (err) {
      return res.status(500).json({ error: err.message });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
