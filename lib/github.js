const API = 'https://api.github.com';

function repoInfo() {
  const repo = process.env.GITHUB_REPO;       // format "owner/nom-du-repo"
  const branch = process.env.GITHUB_BRANCH || 'main';
  const token = process.env.GITHUB_TOKEN;
  if (!repo || !token) {
    throw new Error('Configuration manquante : GITHUB_REPO et/ou GITHUB_TOKEN ne sont pas définis sur Vercel.');
  }
  return { repo, branch, token };
}

async function ghFetch(url, options = {}) {
  const { token } = repoInfo();
  return fetch(url, {
    ...options,
    headers: {
      'Authorization': `Bearer ${token}`,
      'Accept': 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      ...(options.headers || {}),
    },
  });
}

/** Lit un fichier du repo. Renvoie { sha, content (texte décodé) } ou null si absent. */
async function getFile(path) {
  const { repo, branch } = repoInfo();
  const res = await ghFetch(`${API}/repos/${repo}/contents/${encodeURI(path)}?ref=${branch}`);
  if (res.status === 404) return null;
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Lecture GitHub échouée (${path}) : ${res.status} ${body}`);
  }
  const data = await res.json();
  return { sha: data.sha, content: Buffer.from(data.content, 'base64').toString('utf-8') };
}

/**
 * Crée ou met à jour un fichier (commit direct sur la branche).
 * - content : texte brut (sera encodé en base64), sauf si isBase64=true (déjà encodé, ex: image)
 * - sha : requis si le fichier existe déjà (sinon GitHub refuse l'écrasement), null pour une création
 */
async function putFile(path, content, message, sha, isBase64 = false) {
  const { repo, branch } = repoInfo();
  const base64Content = isBase64 ? content : Buffer.from(content, 'utf-8').toString('base64');
  const body = { message, content: base64Content, branch };
  if (sha) body.sha = sha;

  const res = await ghFetch(`${API}/repos/${repo}/contents/${encodeURI(path)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const errBody = await res.text();
    throw new Error(`Écriture GitHub échouée (${path}) : ${res.status} ${errBody}`);
  }
  return res.json();
}

async function deleteFile(path, message, sha) {
  const { repo, branch } = repoInfo();
  const res = await ghFetch(`${API}/repos/${repo}/contents/${encodeURI(path)}`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, sha, branch }),
  });
  if (!res.ok) {
    const errBody = await res.text();
    throw new Error(`Suppression GitHub échouée (${path}) : ${res.status} ${errBody}`);
  }
  return res.json();
}

module.exports = { getFile, putFile, deleteFile };
