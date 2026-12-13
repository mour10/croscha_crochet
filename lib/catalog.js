const fs = require('fs');
const path = require('path');

/**
 * Charge le catalogue côté serveur : les prix ne sont JAMAIS lus depuis le navigateur du client.
 * 1) lecture du fichier products.json déployé avec la fonction (voir vercel.json → includeFiles)
 * 2) à défaut, lecture publique de /products.json sur le site lui-même
 */
async function loadProducts(siteUrl) {
  try {
    const raw = fs.readFileSync(path.join(process.cwd(), 'products.json'), 'utf-8');
    return JSON.parse(raw);
  } catch (e) {
    const res = await fetch(`${siteUrl}/products.json`);
    if (!res.ok) throw new Error('Catalogue introuvable');
    return res.json();
  }
}

module.exports = { loadProducts };
