const { requireAuth } = require('../lib/auth');
const { getFile, putFile } = require('../lib/github');

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Méthode non autorisée' });
  }

  const session = requireAuth(req);
  if (!session) {
    return res.status(401).json({ error: 'Session expirée ou invalide, reconnecte-toi.' });
  }

  const { id } = req.body || {};
  if (id === undefined || id === null) {
    return res.status(400).json({ error: 'id manquant' });
  }

  try {
    const file = await getFile('products.json');
    if (!file) {
      return res.status(404).json({ error: 'products.json introuvable' });
    }
    const products = JSON.parse(file.content);
    const filtered = products.filter(p => p.id !== id);
    if (filtered.length === products.length) {
      return res.status(404).json({ error: 'Produit introuvable' });
    }

    await putFile(
      'products.json',
      JSON.stringify(filtered, null, 2),
      `Suppression produit #${id}`,
      file.sha
    );

    res.status(200).json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
