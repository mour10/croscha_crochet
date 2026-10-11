/* =================================================================
   Croscha Crochet — logique partagée entre toutes les pages
   (panier, menu mobile, toast, et catalogue si la page en a un)
   ================================================================= */

const iconSVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2"><circle cx="12" cy="12" r="9"/><path d="M8 13c1.6 1.6 3.6 2 4.8.8s.4-3.6-1.2-3.6-2.4 2.4-.8 4"/></svg>`;

const labelFor = (cat) => ({
  haut: "Haut", robe: "Robe", jupe: "Jupe", bonnet: "Bonnet",
  bikini: "Bikini", sac: "Sac", ensemble: "Ensemble", short: "Short",
}[cat] || cat);

function availBadgeHtml(p) {
  const avail = p.availability === "commande" ? "commande" : "stock";
  const label = avail === "commande" ? "Fait sur commande · 2-3 semaines" : "En stock · expédié sous 4 à 5 jours";
  return `<span class="avail-badge avail-badge--${avail}">${label}</span>`;
}

/* ---------------- PANIER (persistant entre les pages via localStorage) ---------------- */
const CART_KEY = "croscha_cart";

function loadCart() {
  try {
    return JSON.parse(localStorage.getItem(CART_KEY)) || [];
  } catch {
    return [];
  }
}
function saveCart() {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
}

let cart = loadCart();
let products = [];
let currentFilter = "tout";
let selectedSize = null;
let modalQty = 1;

/* ---------------- CATALOGUE (grille complète sur boutique.html, aperçu sur index.html) ---------------- */
function productCardHtml(p) {
  return `
    <div class="card" onclick="openProduct(${p.id})">
      <div class="card-media" style="--tone1:${p.tones[0]};--tone2:${p.tones[1]}">
        <span class="card-tag">${labelFor(p.cat)}</span>
        ${p.img ? `<img src="${p.img}" alt="${p.name}" class="media-img">` : iconSVG}
      </div>
      <div class="card-body">
        <div class="card-cat">${labelFor(p.cat).toUpperCase()}</div>
        <div class="card-name">${p.name}</div>
        ${availBadgeHtml(p)}
        <div class="card-foot">
          <div class="card-price">${p.price} €</div>
          <button class="card-add" onclick="event.stopPropagation(); quickAdd(${p.id})">Ajouter</button>
        </div>
      </div>
    </div>`;
}

function renderGrid() {
  const grid = document.getElementById("grid");
  if (!grid) return;
  const list = currentFilter === "tout" ? products : products.filter(p => p.cat === currentFilter);
  grid.innerHTML = list.map(productCardHtml).join("");
}

/* Aperçu de quelques pièces (page d'accueil) : les 4 dernières ajoutées au catalogue */
function renderFeatured() {
  const el = document.getElementById("featuredGrid");
  if (!el) return;
  const list = products.slice(-4).reverse();
  el.innerHTML = list.map(productCardHtml).join("");
}

function initCatalog() {
  const grid = document.getElementById("grid");
  const featured = document.getElementById("featuredGrid");
  const catRow = document.getElementById("catRow");
  if (!grid && !featured) return; // Page sans catalogue (histoire, contact)

  fetch("products.json")
    .then(r => r.json())
    .then(data => { products = data; renderGrid(); renderFeatured(); })
    .catch(() => {
      const msg = '<p style="padding:40px;color:#8a8a80">Impossible de charger le catalogue pour le moment.</p>';
      if (grid) grid.innerHTML = msg;
      if (featured) featured.innerHTML = msg;
    });

  if (catRow) {
    catRow.addEventListener("click", e => {
      const btn = e.target.closest(".cat-pill");
      if (!btn) return;
      document.querySelectorAll(".cat-pill").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      currentFilter = btn.dataset.cat;
      renderGrid();
    });
  }
}

/* ---------------- MODAL PRODUIT ---------------- */
function openProduct(id) {
  const p = products.find(x => x.id === id);
  if (!p) return;
  selectedSize = p.sizes[0];
  modalQty = 1;
  document.getElementById("modalContent").innerHTML = `
    <div class="modal-media" style="--tone1:${p.tones[0]};--tone2:${p.tones[1]}">
      ${p.img ? `<img src="${p.img}" alt="${p.name}" class="media-img">` : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1"><circle cx="12" cy="12" r="9"/><path d="M8 13c1.6 1.6 3.6 2 4.8.8s.4-3.6-1.2-3.6-2.4 2.4-.8 4"/></svg>'}
    </div>
    <div class="modal-body">
      <button class="btn modal-close" onclick="closeAll()" style="padding:4px">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M6 6l12 12M18 6L6 18"/></svg>
      </button>
      <div class="modal-cat">${labelFor(p.cat).toUpperCase()}</div>
      <div class="modal-name">${p.name}</div>
      <div class="modal-price">${p.price} €</div>
      <div class="modal-avail">${availBadgeHtml(p)}</div>
      <p class="modal-desc">${p.desc}</p>
      <div class="opt-label">Taille</div>
      <div class="sizes" id="sizeRow">
        ${p.sizes.map(s => `<button class="size-btn ${s === selectedSize ? 'active' : ''}" data-size="${s}">${s}</button>`).join("")}
      </div>
      <div class="modal-actions">
        <div class="qty">
          <button onclick="changeModalQty(-1)">−</button>
          <span id="modalQtyLabel">1</span>
          <button onclick="changeModalQty(1)">+</button>
        </div>
        <button class="btn btn-primary" style="flex:1" onclick="addToCart(${p.id})">Ajouter au panier</button>
      </div>
    </div>
  `;
  document.getElementById("sizeRow").addEventListener("click", e => {
    const b = e.target.closest(".size-btn");
    if (!b) return;
    selectedSize = b.dataset.size;
    document.querySelectorAll(".size-btn").forEach(x => x.classList.remove("active"));
    b.classList.add("active");
  });
  document.getElementById("modalOverlay")?.classList.add("show");
}
function changeModalQty(delta) {
  modalQty = Math.max(1, modalQty + delta);
  document.getElementById("modalQtyLabel").textContent = modalQty;
}

/* ---------------- PANIER : actions ---------------- */
function quickAdd(id) {
  const p = products.find(x => x.id === id);
  if (!p) return;
  selectedSize = p.sizes[0];
  addToCart(id, 1, true);
}
function addToCart(id, qty, silent) {
  const p = products.find(x => x.id === id);
  if (!p) return;
  qty = qty || modalQty;
  const size = selectedSize;
  const existing = cart.find(c => c.id === id && c.size === size);
  if (existing) { existing.qty += qty; } else { cart.push({ ...p, size, qty }); }
  saveCart();
  updateCartCount();
  renderDrawer();
  if (!silent) closeAll();
  showCartToast(p, size, qty);
}
function changeQty(index, delta) {
  cart[index].qty += delta;
  if (cart[index].qty <= 0) cart.splice(index, 1);
  saveCart();
  updateCartCount();
  renderDrawer();
}
function removeItem(index) {
  cart.splice(index, 1);
  saveCart();
  updateCartCount();
  renderDrawer();
}
function updateCartCount() {
  const count = cart.reduce((s, c) => s + c.qty, 0);
  const el = document.getElementById("cartCount");
  if (!el) return;
  el.textContent = count;
  el.style.display = count > 0 ? "flex" : "none";
}
function renderDrawer() {
  const itemsEl = document.getElementById("drawerItems");
  const footEl = document.getElementById("drawerFoot");
  if (!itemsEl || !footEl) return;
  if (cart.length === 0) {
    itemsEl.innerHTML = `<div class="drawer-empty">Ton panier est encore vide.<br>Va choisir une pièce faite pour toi ♥</div>`;
    footEl.innerHTML = "";
    return;
  }
  itemsEl.innerHTML = cart.map((c, i) => `
    <div class="drawer-item">
      <div class="di-media" style="--tone1:${c.tones[0]};--tone2:${c.tones[1]}">${c.img ? `<img src="${c.img}" alt="${c.name}" class="media-img">` : iconSVG}</div>
      <div class="di-info">
        <div class="di-name">${c.name}</div>
        <div class="di-meta">Taille ${c.size}</div>
        <div class="di-row">
          <div class="qty">
            <button onclick="changeQty(${i},-1)">−</button>
            <span>${c.qty}</span>
            <button onclick="changeQty(${i},1)">+</button>
          </div>
          <button class="di-remove" onclick="removeItem(${i})">retirer</button>
        </div>
      </div>
    </div>
  `).join("");
  const subtotal = cart.reduce((s, c) => s + c.price * c.qty, 0);
  footEl.innerHTML = `
    <div class="subtotal-row"><span>Sous-total</span><strong>${subtotal} €</strong></div>
    <button class="btn btn-primary" onclick="checkout()">Passer commande</button>
    <div class="drawer-note">Livraison et taxes calculées à l'étape suivante</div>
  `;
}
function checkout() {
  showToast("Étape suivante : connecter un module de paiement (Stripe, PayPal…)");
}

/* ---------------- UI HELPERS (disponibles sur toutes les pages) ---------------- */
function openCart() {
  renderDrawer();
  document.getElementById("drawer")?.classList.add("open");
  document.getElementById("overlay")?.classList.add("show");
}
function closeAll() {
  document.getElementById("drawer")?.classList.remove("open");
  document.getElementById("overlay")?.classList.remove("show");
  document.getElementById("modalOverlay")?.classList.remove("show");
}
function showToast(msg) {
  const t = document.getElementById("toast");
  if (!t) return;
  t.classList.remove("cart-toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => t.classList.remove("show"), 2600);
}

/* Notification enrichie affichée en bas de l'écran quand un produit est ajouté au panier,
   avec sa photo — pour que ce soit visible et que le client ne l'oublie pas. */
function showCartToast(product, size, qty) {
  const t = document.getElementById("toast");
  if (!t) return;
  const safeName = escapeHtmlToast(product.name);
  const media = product.img
    ? `<img src="${product.img}" alt="${safeName}" class="cart-toast-img">`
    : `<div class="cart-toast-img cart-toast-img--empty">${iconSVG}</div>`;
  t.innerHTML = `
    ${media}
    <div class="cart-toast-info">
      <strong>Ajouté au panier ✓</strong>
      <span>${safeName} · Taille ${size}${qty > 1 ? ` · x${qty}` : ""}</span>
    </div>
    <button type="button" class="cart-toast-btn" onclick="openCart()">Voir le panier</button>
  `;
  t.classList.add("show", "cart-toast");
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => {
    t.classList.remove("show");
    setTimeout(() => t.classList.remove("cart-toast"), 300);
  }, 4500);
}
function escapeHtmlToast(str) {
  const d = document.createElement("div");
  d.textContent = str;
  return d.innerHTML;
}

/* ---------------- INIT commun à toutes les pages ---------------- */
document.addEventListener("DOMContentLoaded", () => {
  updateCartCount();
  initCatalog();

  // Ferme le menu mobile si on clique en dehors du menu ou du bouton burger
  document.addEventListener("click", (e) => {
    const nav = document.querySelector("nav.links");
    const burger = document.querySelector(".burger");
    if (!nav || !burger) return;
    if (nav.classList.contains("mobile-open") && !nav.contains(e.target) && !burger.contains(e.target)) {
      nav.classList.remove("mobile-open");
      burger.classList.remove("open");
    }
  });
});
