const crypto = require('crypto');

/**
 * Signe un token simple (façon JWT allégé) : base64(payload).signature
 * Pas besoin de base de données de sessions : tout est vérifiable avec SESSION_SECRET.
 */
function sign(payload, secret) {
  if (!secret) throw new Error('SESSION_SECRET manquant');
  const data = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(data).digest('base64url');
  return `${data}.${sig}`;
}

function verify(token, secret) {
  if (!token || !secret) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  const expected = crypto.createHmac('sha256', secret).update(data).digest('base64url');
  try {
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  } catch {
    return null;
  }
  try {
    const payload = JSON.parse(Buffer.from(data, 'base64url').toString());
    if (payload.exp && Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

/** Vérifie l'en-tête Authorization: Bearer <token> d'une requête API. Renvoie le payload ou null. */
function requireAuth(req) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  return verify(token, process.env.SESSION_SECRET);
}

module.exports = { sign, verify, requireAuth };
