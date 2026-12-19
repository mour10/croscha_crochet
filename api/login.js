const crypto = require('crypto');
const { sign } = require('../lib/auth');

// Limite de tentatives (par IP, en mémoire : freine les essais répétés)
const attempts = new Map();
const MAX = 5, WINDOW = 15 * 60 * 1000;
function tooMany(ip) {
  const now = Date.now();
  const a = (attempts.get(ip) || []).filter(t => now - t < WINDOW);
  attempts.set(ip, a);
  return a.length >= MAX;
}
function fail(ip) { const a = attempts.get(ip) || []; a.push(Date.now()); attempts.set(ip, a); }
function same(a, b) {
  const x = crypto.createHash('sha256').update(String(a)).digest();
  const y = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(x, y);
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Méthode non autorisée' });
  }

  const ip = String((req.headers['x-forwarded-for'] || '').split(',')[0] || req.socket?.remoteAddress || 'ip').trim();
  if (tooMany(ip)) {
    return res.status(429).json({ error: 'Trop de tentatives. Réessaie dans 15 minutes.' });
  }

  const { username, password } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ error: 'Identifiant et mot de passe requis' });
  }

  let users;
  try {
    users = JSON.parse(process.env.ADMIN_USERS || '[]');
  } catch {
    return res.status(500).json({ error: "La variable ADMIN_USERS n'est pas un JSON valide" });
  }

  const user = users.find(u => same(u.username, username) & same(u.password, password));
  if (!user) {
    fail(ip);
    await sleep(600);
    return res.status(401).json({ error: 'Identifiant ou mot de passe incorrect' });
  }

  let token;
  try {
    token = sign({ u: username, exp: Date.now() + 1000 * 60 * 60 * 12 }, process.env.SESSION_SECRET);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }

  res.status(200).json({ token, username });
};
