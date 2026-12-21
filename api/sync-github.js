import {
  GITHUB_REPO_OWNER,
  GITHUB_REPO_NAME,
  GITHUB_BRANCH,
  applyCors,
  resolveWriteGitHubToken,
  updateMultipleFilesOnGitHub
} from './_auth.js';

export default async function handler(req, res) {
  applyCors(req, res, 'GET, POST, OPTIONS');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const token = resolveWriteGitHubToken(req);

  if (!token) {
    return res.status(401).json({
      error: 'Akses ditolak. Silakan masukkan Personal Access Token GitHub Admin yang valid di pengaturan Cloud Dashboard.'
    });
  }

  try {
    // If POST with config payload, commit files to GitHub
    if (req.method === 'POST' && req.body && req.body.config) {
      const configObj = req.body.config;
      if (!Array.isArray(configObj.backgrounds) || !Array.isArray(configObj.timeSlots)) {
        return res.status(400).json({ error: 'Struktur konfigurasi tidak valid.' });
      }
      configObj.lastUpdated = new Date().toISOString();
      const contentStr = JSON.stringify(configObj, null, 2);
      const commitMsg = String(
        req.body.commitMessage ||
          `Update studio config via Hamasa.Pict Manager [${new Date().toLocaleTimeString('id-ID')}]`
      ).slice(0, 200);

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
        message: 'Perubahan telah disimpan dan dikirim ke GitHub repository! Vercel otomatis melakukan deployment pembaruan website dalam ~30-60 detik.',
        branch: GITHUB_BRANCH,
        lastCommit: commitMsg,
        lastUpdated: configObj.lastUpdated
      });
    }

    // Check latest commit status on GitHub (authenticated only)
    const logRes = await fetch(
      `https://api.github.com/repos/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/commits?per_page=1&sha=${GITHUB_BRANCH}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/vnd.github+json',
          'User-Agent': 'HamasaPict-VercelAdmin'
        }
      }
    );

    const commits = await logRes.json();
    const lastCommit =
      Array.isArray(commits) && commits.length > 0
        ? `${commits[0].sha.substring(0, 7)} - ${commits[0].commit.message}`
        : 'Commit synced';

    return res.status(200).json({
      success: true,
      message: 'Perubahan telah tersimpan di GitHub repository! Vercel otomatis melakukan deployment pembaruan website dalam ~30-60 detik.',
      branch: GITHUB_BRANCH,
      lastCommit
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
