const { loadProducts } = require('../lib/catalog');
const { SHIPPING, shippingFor } = require('../lib/shipping');

const MOLLIE = 'https://api.mollie.com/v2';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function siteUrl(req) {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, '');
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  return `https://${host}`;
}

const clean = (v, max) => String(v === undefined || v === null ? '' : v).trim().slice(0, max);
const euros = (n) => (Math.round(n * 100) / 100).toFixed(2);

async function mollie(path, options) {
  const res = await fetch(`${MOLLIE}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${process.env.MOLLIE_API_KEY}`,
      'Content-Type': 'application/json',
      ...(options && options.headers),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.detail || data.title || `Mollie ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return data;
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Méthode non autorisée' });
  if (!process.env.MOLLIE_API_KEY) {
    return res.status(500).json({ error: 'Le paiement n’est pas encore configuré.' });
  }

  const body = req.body || {};
  const c = body.customer || {};
  const items = Array.isArray(body.items) ? body.items : [];

  // ---- validation du client ----
  const customer = {
    name: clean(c.name, 80),
    email: clean(c.email, 120),
    phone: clean(c.phone, 30),
    address: clean(c.address, 120),
    postcode: clean(c.postcode, 12),
    city: clean(c.city, 60),
    country: clean(c.country, 2).toUpperCase(),
  };
  if (!customer.name || !EMAIL_RE.test(customer.email) || !customer.address ||
      !customer.postcode || !customer.city) {
    return res.status(400).json({ error: 'Merci de remplir tous les champs obligatoires.' });
  }
  if (!SHIPPING[customer.country]) {
    return res.status(400).json({ error: 'Nous ne livrons pas encore dans ce pays.' });
  }
  if (body.consent !== true) {
    return res.status(400).json({ error: 'Merci d’accepter les conditions générales de vente.' });
  }
  if (items.length === 0 || items.length > 20) {
    return res.status(400).json({ error: 'Panier vide ou trop grand.' });
  }

  try {
    // ---- prix recalculés côté serveur ----
    const site = siteUrl(req);
    const products = await loadProducts(site);
    let subtotal = 0;
    const lines = [];
    for (const it of items) {
      const p = products.find((x) => x.id === it.id);
      const qty = Number(it.qty);
      if (!p || !Number.isInteger(qty) || qty < 1 || qty > 10) {
        return res.status(400).json({ error: 'Un article de ton panier n’est plus disponible.' });
      }
      const size = clean(it.size, 20);
      if (!Array.isArray(p.sizes) || !p.sizes.includes(size)) {
        return res.status(400).json({ error: 'Taille invalide pour un article.' });
      }
      subtotal += p.price * qty;
      lines.push({ id: p.id, name: p.name, size, qty, avail: p.availability === 'commande' ? 'C' : 'S' });
    }
    const shipping = shippingFor(customer.country, subtotal);
    const total = subtotal + shipping;

    const [givenName, ...rest] = customer.name.split(/\s+/);
    const addr = {
      streetAndNumber: customer.address,
      postalCode: customer.postcode,
      city: customer.city,
      country: customer.country,
      givenName,
      familyName: rest.join(' ') || givenName,
      email: customer.email,
    };

    // Résumé de commande lisible dans le tableau de bord Mollie (metadata limitée à ~1 Ko)
    const summary = lines.map((l) => `${l.name} (${l.size}) x${l.qty} [${l.avail}]`).join(' | ').slice(0, 520);
    const metadata = {
      commande: summary,
      livraison: `${customer.name}, ${customer.address}, ${customer.postcode} ${customer.city}, ${customer.country}`.slice(0, 220),
      contact: `${customer.email} ${customer.phone}`.trim(),
      sous_total: euros(subtotal),
      frais_port: euros(shipping),
    };

    const payment = await mollie('/payments', {
      method: 'POST',
      body: JSON.stringify({
        amount: { currency: 'EUR', value: euros(total) },
        description: `Croscha Crochet — ${lines.reduce((s, l) => s + l.qty, 0)} article(s)`,
        redirectUrl: `${site}/merci.html`,
        locale: 'fr_FR',
        billingAddress: addr,
        shippingAddress: addr,
        metadata,
      }),
    });

    // L'identifiant du paiement n'existe qu'après sa création : on l'ajoute au lien de retour
    // pour que merci.html puisse vérifier le statut réel du paiement.
    try {
      await mollie(`/payments/${payment.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ redirectUrl: `${site}/merci.html?id=${payment.id}` }),
      });
    } catch (e) {
      // non bloquant : la page de remerciement affichera un message générique
    }

    return res.status(200).json({ checkoutUrl: payment._links.checkout.href });
  } catch (err) {
    console.error('checkout error:', err.message);
    return res.status(502).json({ error: 'Le paiement n’a pas pu être démarré. Réessaie dans un instant.' });
  }
};
