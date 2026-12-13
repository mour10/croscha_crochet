/**
 * Zones de livraison et frais — SOURCE UNIQUE (utilisée par l'API et affichée sur commande.html).
 *
 * ⚠️ VALEURS D'EXEMPLE : à remplacer par tes vrais pays et tarifs avant d'ouvrir les ventes.
 * Les montants sont en euros (TTC). Zone desservie : les 27 pays de l'Union européenne. Pour offrir la livraison à partir d'un montant, renseigne
 * FREE_SHIPPING_FROM (ex. 100) ; laisse null pour ne jamais l'offrir.
 */
const SHIPPING = {
  // Pays-Bas, puis pays voisins, puis le reste de l'Union européenne (tarifs d'exemple, par palier)
  NL: { label: 'Pays-Bas', fee: 5.95 },
  BE: { label: 'Belgique', fee: 7.95 },
  FR: { label: 'France', fee: 8.95 },
  DE: { label: 'Allemagne', fee: 8.95 },
  LU: { label: 'Luxembourg', fee: 8.95 },
  AT: { label: 'Autriche', fee: 9.95 },
  BG: { label: 'Bulgarie', fee: 9.95 },
  HR: { label: 'Croatie', fee: 9.95 },
  CY: { label: 'Chypre', fee: 9.95 },
  CZ: { label: 'Tchéquie', fee: 9.95 },
  DK: { label: 'Danemark', fee: 9.95 },
  EE: { label: 'Estonie', fee: 9.95 },
  FI: { label: 'Finlande', fee: 9.95 },
  GR: { label: 'Grèce', fee: 9.95 },
  HU: { label: 'Hongrie', fee: 9.95 },
  IE: { label: 'Irlande', fee: 9.95 },
  IT: { label: 'Italie', fee: 9.95 },
  LV: { label: 'Lettonie', fee: 9.95 },
  LT: { label: 'Lituanie', fee: 9.95 },
  MT: { label: 'Malte', fee: 9.95 },
  PL: { label: 'Pologne', fee: 9.95 },
  PT: { label: 'Portugal', fee: 9.95 },
  RO: { label: 'Roumanie', fee: 9.95 },
  SK: { label: 'Slovaquie', fee: 9.95 },
  SI: { label: 'Slovénie', fee: 9.95 },
  ES: { label: 'Espagne', fee: 9.95 },
  SE: { label: 'Suède', fee: 9.95 },
};
const FREE_SHIPPING_FROM = null;

function shippingFor(country, subtotal) {
  const zone = SHIPPING[country];
  if (!zone) return null;
  if (FREE_SHIPPING_FROM !== null && subtotal >= FREE_SHIPPING_FROM) return 0;
  return zone.fee;
}

module.exports = { SHIPPING, FREE_SHIPPING_FROM, shippingFor };
