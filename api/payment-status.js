module.exports = async (req, res) => {
  const id = String((req.query && req.query.id) || '');
  if (!/^tr_[A-Za-z0-9]{4,40}$/.test(id)) return res.status(400).json({ error: 'id invalide' });
  if (!process.env.MOLLIE_API_KEY) return res.status(500).json({ error: 'Paiement non configuré' });
  try {
    const r = await fetch(`https://api.mollie.com/v2/payments/${id}`, {
      headers: { Authorization: `Bearer ${process.env.MOLLIE_API_KEY}` },
    });
    if (!r.ok) return res.status(404).json({ error: 'Paiement introuvable' });
    const p = await r.json();
    res.setHeader('Cache-Control', 'no-store');
    // on ne renvoie que le statut : aucune donnée personnelle
    return res.status(200).json({ status: p.status });
  } catch (e) {
    return res.status(502).json({ error: 'Vérification impossible' });
  }
};
