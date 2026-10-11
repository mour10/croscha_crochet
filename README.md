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

- [ ] Brancher un vrai système de paiement (le bouton "Passer commande" est un placeholder — Stripe
      Payment Links recommandé, pas de backend supplémentaire nécessaire)
- [ ] Modifier un produit existant depuis la console (aujourd'hui : publier / supprimer seulement)
- [ ] Nom de domaine personnalisé à connecter sur Vercel si besoin

## Stack

- **Site public** : HTML5 / CSS3 / JavaScript vanilla — aucune dépendance, aucun build
- **Console admin** : même stack, + 3 fonctions serverless Node.js (aucune dépendance npm, utilise
  uniquement les modules natifs de Node et l'API REST de GitHub)
- **Hébergement** : Vercel (déploiement automatique à chaque push sur `main`)
- **Données** : `products.json`, versionné dans le repo Git — pas de base de données
