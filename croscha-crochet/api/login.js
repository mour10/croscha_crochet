const { sign } = require('../lib/auth');

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Méthode non autorisée' });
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

  const user = users.find(u => u.username === username && u.password === password);
  if (!user) {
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
