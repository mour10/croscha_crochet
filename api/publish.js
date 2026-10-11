const { requireAuth } = require('../lib/auth');
const { getFile, putFile } = require('../lib/github');

function slugify(str) {
  return String(str)
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 40);
}

const ALLOWED_CATS = ['haut', 'jupe', 'robe', 'bonnet', 'bikini', 'sac', 'ensemble', 'short'];

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Méthode non autorisée' });
  }

  const session = requireAuth(req);
  if (!session) {
    return res.status(401).json({ error: 'Session expirée ou invalide, reconnecte-toi.' });
  }

  const { name, cat, price, desc, sizes, availability, imageBase64, imageMime } = req.body || {};

  if (!name || !cat || !price || !imageBase64) {
    return res.status(400).json({ error: 'Champs manquants : nom, catégorie, prix et photo sont obligatoires.' });
  }
  if (!ALLOWED_CATS.includes(cat)) {
    return res.status(400).json({ error: `Catégorie inconnue : ${cat}` });
  }
  const priceNum = Number(price);
  if (!Number.isFinite(priceNum) || priceNum <= 0) {
    return res.status(400).json({ error: 'Prix invalide' });
  }
  const avail = availability === 'commande' ? 'commande' : 'stock';

  try {
    // 1. Charger le catalogue actuel
    const file = await getFile('products.json');
    const products = file ? JSON.parse(file.content) : [];

    // 2. Nouvel identifiant
    const nextId = products.length ? Math.max(...products.map(p => p.id)) + 1 : 1;

    // 3. Envoyer la photo dans images/
    const ext = (imageMime || 'image/jpeg').includes('png') ? 'png' : 'jpg';
    const imgPath = `images/post-${nextId}-${slugify(name) || 'produit'}.${ext}`;
    const base64Data = String(imageBase64).split(',').pop();
    await putFile(imgPath, base64Data, `Ajout photo : ${name}`, null, true);

    // 4. Construire et ajouter le nouveau produit
    const newProduct = {
      id: nextId,
      cat,
      name: String(name).trim(),
      price: priceNum,
      tones: ['#E8E0D0', '#D8C7AA'],
      img: imgPath,
      desc: (desc || '').trim(),
      sizes: Array.isArray(sizes) && sizes.length ? sizes : ['Unique'],
      availability: avail,
    };
    products.push(newProduct);

    // 5. Sauvegarder le catalogue mis à jour
    await putFile(
      'products.json',
      JSON.stringify(products, null, 2),
      `Publication : ${name}`,
      file ? file.sha : null
    );

    res.status(200).json({ success: true, product: newProduct });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
