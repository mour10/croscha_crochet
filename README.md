# Croscha Crochet — Site vitrine / boutique + console admin

Site vitrine pour **Croscha Crochet**, marque de vêtements et accessoires en crochet fait main.
Déployé sur **Vercel**, connecté au repo GitHub `mour10/croscha_crochet`.

## Structure du projet

```
croscha-crochet/
├── index.html           # Page d'accueil
├── boutique.html         # Catalogue filtrable
├── histoire.html         # Notre histoire / à propos
├── contact.html          # Contact + newsletter
├── admin.html            # Console d'administration (privée)
├── styles.css            # CSS partagé par toutes les pages publiques
├── main.js               # JS partagé (panier persistant, catalogue, modal, menu mobile)
├── products.json         # Catalogue — source de vérité, modifiée par la console admin
├── images/
│   ├── logo.jpg
│   └── product-XX.jpg / post-XX-....jpg
├── api/                   # Fonctions serverless (Vercel)
│   ├── login.js            # Connexion admin
│   ├── publish.js          # Publier un nouveau produit
│   └── delete.js           # Supprimer un produit
├── lib/                   # Modules partagés par les fonctions ci-dessus
│   ├── auth.js              # Signature/vérification des sessions
│   └── github.js            # Lecture/écriture de fichiers via l'API GitHub
└── README.md
```

## Le site public (4 pages)

Aucune installation ni build nécessaire — c'est du HTML/CSS/JS pur, en site multi-pages classique
(chaque page est un vrai fichier `.html`, pas une ancre sur une page unique). Le catalogue est
chargé dynamiquement depuis `products.json` sur `boutique.html` (pas besoin de rebuild pour voir un
nouveau produit une fois qu'il est publié et déployé). **Le panier persiste entre les pages**
(stocké dans le `localStorage` du navigateur du visiteur).

### Où modifier quoi

- **Couleurs / typographies** : variables CSS en haut de `styles.css`, bloc `:root{...}`
- **Produits** : `products.json` (voir plus bas — normalement géré via `/admin.html`)
- **Catégories** : boutons `.cat-pill` dans `boutique.html`, + `labelFor()` dans `main.js` (à garder synchronisé)
- **Textes propres à une page** : directement dans le fichier `.html` correspondant
- **Header / footer / panier** : dupliqués dans chaque page (pas de système de templates — pense à
  répercuter un changement de nav ou de footer sur les 4 pages si tu en modifies un)

## La console admin (`/admin.html`)

Une interface façon réseau social pour publier un produit (photo + nom + prix + description) sans
toucher au code. Chaque publication déclenche un vrai commit Git sur le repo, ce qui redéploie
automatiquement le site sur Vercel (compte ~20-40 secondes entre la publication et la mise en
ligne effective).

**Accès** : `https://ton-domaine.vercel.app/admin.html`

### Mise en place (à faire une seule fois)

Il faut définir 5 variables d'environnement dans **Vercel → Project Settings → Environment
Variables** :

| Variable | Exemple | Description |
|---|---|---|
| `GITHUB_TOKEN` | `ghp_xxxxxxxxxxxx` | Token d'accès GitHub (voir ci-dessous) |
| `GITHUB_REPO` | `mour10/croscha_crochet` | `utilisateur/nom-du-repo` |
| `GITHUB_BRANCH` | `main` | Branche sur laquelle publier |
| `ADMIN_USERS` | `[{"username":"mour","password":"..."},{"username":"collegue","password":"..."}]` | Liste JSON des comptes autorisés |
| `SESSION_SECRET` | une longue chaîne aléatoire | Sert à signer les sessions de connexion |

**1. Créer le token GitHub** (donne à la console le droit d'écrire sur le repo) :
- Sur GitHub : `Settings` (ton profil) → `Developer settings` → `Personal access tokens` →
  `Fine-grained tokens` → `Generate new token`
- Repository access : sélectionner uniquement `croscha_crochet`
- Permissions : `Contents` → `Read and write`
- Générer, copier le token (il ne sera plus jamais affiché) → coller dans `GITHUB_TOKEN` sur Vercel

**2. Définir les comptes admin** : dans `ADMIN_USERS`, mets un JSON valide, un objet par personne.
Pour ajouter/retirer quelqu'un plus tard, il suffit de modifier cette variable sur Vercel (pas
besoin de toucher au code) et de redéployer (Vercel le fait automatiquement après un changement de
variable si tu cliques sur "Redeploy").

**3. `SESSION_SECRET`** : n'importe quelle chaîne longue et aléatoire (ex : générée sur
1password.com/password-generator ou similaire).

⚠️ **Sécurité** : ce système est volontairement simple (mots de passe en clair dans les variables
d'environnement Vercel, qui sont elles-mêmes chiffrées et privées) — adapté à une petite équipe de
confiance, pas à un usage grand public. Ne partage jamais ces identifiants en dehors de l'équipe.

### Utilisation au quotidien

1. Aller sur `/admin.html`, se connecter avec son compte
2. Remplir le formulaire (photo, nom, catégorie, prix, description, tailles) et cliquer sur **Publier**
3. Le produit apparaît immédiatement dans la console, et sur le site public ~30 secondes plus tard
4. Pour retirer un produit : bouton **✕** sur sa vignette dans le catalogue de la console

## Ce qu'il reste à faire

- [x] Paiement **Mollie** codé (voir section ci-dessous) — à tester en mode test avant d'ouvrir les ventes
- [ ] Modifier un produit existant depuis la console (aujourd'hui : publier / supprimer seulement)
- [x] Nom de domaine personnalisé : crochetcroscha.com (OVH → Vercel)
- [ ] **Compléter les pages légales** (`mentions.html`, `confidentialite.html`, `cgv.html`) :
      les champs surlignés en jaune (classe `todo`) sont à remplacer par les vraies informations
      (nom, adresse pro, numéro KvK, TVA, paiement, livraison, frais de retour). Rechercher `todo`
      dans les trois fichiers. Ce sont des modèles : à faire relire avant d'ouvrir les ventes.
- [ ] S'inscrire à la KvK (Kamer van Koophandel) avant de vendre régulièrement aux Pays-Bas
- [ ] Newsletter : le formulaire ouvre aujourd'hui un e-mail pré-rempli (aucun stockage). À remplacer
      par un vrai outil (Mailchimp, Brevo…) plus tard, puis mettre à jour la politique de confidentialité
- [ ] Polices : encore chargées depuis Google Fonts (mentionné dans la politique de confidentialité).
      Pour les héberger soi-même : télécharger Cormorant Garamond et Poppins (woff2) dans `fonts/`
      et remplacer les balises `<link>` Google par des `@font-face` dans `styles.css`

## Paiement (Mollie)

Parcours : panier → `commande.html` (adresse + pays) → `POST /api/checkout` (prix **recalculés côté serveur**
depuis `products.json`) → page de paiement hébergée Mollie (iDEAL, carte, Apple Pay, PayPal selon ce qui est
activé dans le tableau de bord Mollie) → retour sur `merci.html`, qui vérifie le statut via `/api/payment-status`.

Variables d'environnement Vercel (Settings → Environment Variables) :

| Variable | Valeur |
|---|---|
| `MOLLIE_API_KEY` | clé **test** (`test_…`) pour essayer ; clé **live** (`live_…`) une fois le compte validé |
| `SITE_URL` | (facultatif) `https://www.crochetcroscha.com` — sinon déduit de la requête |

Après avoir ajouté la variable : Deployments → Redeploy.

À personnaliser : `lib/shipping.js` (pays livrés et frais — **valeurs d'exemple**).

Les détails de chaque commande (articles, tailles, adresse, e-mail) sont visibles dans le tableau de bord Mollie,
dans les *metadata* du paiement. Il n'y a ni base de données ni envoi d'e-mail automatique propre au site,
et **le stock n'est pas décompté** : une pièce unique peut techniquement être commandée deux fois.

## Stack

- **Site public** : HTML5 / CSS3 / JavaScript vanilla — aucune dépendance, aucun build
- **Console admin** : même stack, + 3 fonctions serverless Node.js (aucune dépendance npm, utilise
  uniquement les modules natifs de Node et l'API REST de GitHub)
- **Hébergement** : Vercel (déploiement automatique à chaque push sur `main`)
- **Données** : `products.json`, versionné dans le repo Git — pas de base de données

## Effets au défilement

Classe `.reveal` = apparition douce au scroll (IntersectionObserver dans `main.js`, désactivé si « réduire les animations »). La page d'accueil présente 8 pièces dans une rangée horizontale façon Apple (`railCardHtml`, accroche magnétique, flèches, glisser à la souris), et un bandeau défilant sous le héros (`.marquee`).

## Plusieurs photos pour un produit (carrousel)
Dans `products.json`, ajoute (en plus de `"img"`) une liste `"imgs"` : `"imgs":["images/bonnet-a.jpg","images/bonnet-b.jpg"]`.
La fiche produit affiche alors un carrousel (glisser au doigt, flèches sur ordinateur, points). Sans `imgs`, une seule photo s'affiche. Les cartes de la boutique utilisent toujours `img`.

## Langues (FR / EN / NL)

- Le sélecteur de langue (globe, en haut à droite) change tout le site ; le choix est mémorisé (`localStorage`, clé `croscha_lang`). Sans choix, la langue du navigateur est utilisée (FR / EN / NL, sinon français).
- Les textes du site restent en français dans le HTML ; `i18n.js` contient les traductions (données `S`, `A`, `D` en haut du fichier).
- Noms et descriptions des produits : `products-i18n.json` (clé = `id` du produit, puis `en` / `nl`). Un produit sans entrée s'affiche en français → pense à ajouter ses traductions quand tu ajoutes un produit.

## Commande par WhatsApp

- Il n'y a plus de paiement sur le site : le bouton « Commander sur WhatsApp » (panier et page `commande.html`) ouvre WhatsApp avec le message déjà écrit (articles, tailles, quantités, total). Le client n'a qu'à appuyer sur « Envoyer ».
- **Numéro WhatsApp : constante `WHATSAPP_NUMBER` tout en haut de `main.js`** (format international, chiffres seulement, ex. `"31612345678"`). Tant qu'elle est vide, la commande est envoyée par e-mail à contact@crochetcroscha.com.
- Les fichiers `api/checkout.js`, `api/payment-status.js` (Mollie) ne sont plus utilisés par le site ; on peut les garder pour plus tard.
