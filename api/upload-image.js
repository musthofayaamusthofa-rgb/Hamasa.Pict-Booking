import {
  GITHUB_REPO_OWNER,
  GITHUB_REPO_NAME,
  GITHUB_BRANCH,
  applyCors,
  resolveWriteGitHubToken,
  sanitizeUploadFolder
} from './_auth.js';

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB max

export default async function handler(req, res) {
  applyCors(req, res, 'POST, OPTIONS');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const token = resolveWriteGitHubToken(req);

    if (!token) {
      return res.status(401).json({
        error: 'Akses ditolak. Silakan masukkan Personal Access Token GitHub Admin yang valid di pengaturan Cloud Dashboard.'
      });
    }

    const { dataUrl, fileName, folder } = req.body || {};
    if (!dataUrl || typeof dataUrl !== 'string') {
      return res.status(400).json({ error: 'dataUrl wajib disertakan.' });
    }

    const commaIdx = dataUrl.indexOf(',');
    if (commaIdx === -1 || !dataUrl.startsWith('data:image/')) {
      return res.status(400).json({ error: 'Format data URL gambar tidak valid.' });
    }

    const headerPart = dataUrl.slice(0, commaIdx);
    const base64Content = dataUrl.slice(commaIdx + 1).replace(/\s/g, '');
    const mimeMatch = headerPart.match(/^data:image\/([a-zA-Z0-9+.-]+)/);
    const rawExt = mimeMatch ? mimeMatch[1].toLowerCase() : '';

    // Tolak SVG untuk mencegah Stored XSS; izinkan hanya raster image aman
    let ext = '';
    if (rawExt === 'jpeg' || rawExt === 'jpg') ext = 'jpg';
    else if (rawExt === 'png') ext = 'png';
    else if (rawExt === 'webp') ext = 'webp';
    else {
      return res.status(400).json({
        error: 'Format gambar tidak didukung. Gunakan format JPG, PNG, atau WebP.'
      });
    }

    const approxBytes = Math.ceil((base64Content.length * 3) / 4);
    if (approxBytes <= 0 || approxBytes > MAX_UPLOAD_BYTES) {
      return res.status(413).json({
        error: 'Ukuran file terlalu besar (maksimal 5 MB setelah kompresi).'
      });
    }

    const targetSubfolder = sanitizeUploadFolder(folder);
    if (!targetSubfolder) {
      return res.status(400).json({
        error: 'Folder tujuan upload tidak valid atau tidak diizinkan.'
      });
    }

    const cleanBaseName = String(fileName || 'foto')
      .replace(/\.[^/.]+$/, '')
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .toLowerCase()
      .slice(0, 80) || 'foto';

    const finalFileName = `${cleanBaseName}_${Date.now()}.${ext}`;
    const filePath = `public/images/${targetSubfolder}/${finalFileName}`;

    // Commit file directly to GitHub repository via GitHub REST API
    const ghUrl = `https://api.github.com/repos/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/contents/${filePath}`;
    const ghRes = await fetch(ghUrl, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'Content-Type': 'application/json',
        'User-Agent': 'HamasaPict-VercelAdmin'
      },
      body: JSON.stringify({
        message: `Upload image ${finalFileName} via Hamasa.Pict Cloud Dashboard`,
        content: base64Content,
        branch: GITHUB_BRANCH
      })
    });

    let ghData = {};
    const cType = ghRes.headers.get('content-type') || '';
    if (cType.includes('application/json')) {
      try {
        ghData = await ghRes.json();
      } catch {}
    }

    if (!ghRes.ok) {
      const errorMsg =
        ghData.message ||
        (await ghRes.text().catch(() => '')) ||
        'Gagal menyimpan foto ke GitHub.';
      return res.status(ghRes.status || 500).json({
        error: errorMsg,
        details: ghData
      });
    }

    const publicUrl = `/images/${targetSubfolder}/${finalFileName}`;
    return res.status(200).json({
      success: true,
      url: publicUrl,
      fileName: finalFileName,
      commitSha: ghData.commit?.sha,
      message: 'Foto berhasil disimpan ke GitHub repository! Vercel otomatis deploy pembaruan.'
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
