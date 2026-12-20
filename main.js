document.documentElement.classList.add("js-on");
/* =================================================================
   Croscha Crochet — logique partagée entre toutes les pages
   (panier, menu mobile, toast, et catalogue si la page en a un)
   ================================================================= */

/* ===== RÉGLAGE : numéro WhatsApp qui reçoit les commandes =====
   Format international, chiffres uniquement, sans + ni espaces (ex. "31612345678").
   Laisser vide ("") : en attendant, la commande est envoyée par e-mail à contact@crochetcroscha.com. */
const WHATSAPP_NUMBER = "31684847164";

const iconSVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2"><circle cx="12" cy="12" r="9"/><path d="M8 13c1.6 1.6 3.6 2 4.8.8s.4-3.6-1.2-3.6-2.4 2.4-.8 4"/></svg>`;

const labelFor = (cat) => t({
  haut: "Haut", robe: "Robe", jupe: "Jupe", bonnet: "Bonnet",
  bikini: "Bikini", sac: "Sac", ensemble: "Ensemble", short: "Short & pantalon", drapeau: "Drapeau",
}[cat] || cat);

function availBadgeHtml(p) {
  const avail = p.availability === "commande" ? "commande" : "stock";
  const label = avail === "commande" ? t("Fait sur commande · 2-3 semaines") : t("En stock · expédié sous 4 à 5 jours");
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
let selectedColor = 0;
let customNote = "";
let selectedOpts = [];
function optsText(p, opts) { return (p.options || []).map((o, k) => t(o.label) + " : " + t(o.choices[(opts || [])[k] || 0])).join(", "); }
let customBands = [null, null, null, null];
const BAND_COLORS = [
  ["Rouge", "#C4262B"], ["Orange", "#E8731A"], ["Jaune", "#E0AE2A"], ["Vert", "#2E7D32"], ["Vert clair", "#8BC34A"], ["Bleu ciel", "#6EC1E4"],
  ["Bleu", "#1F5FBF"], ["Bleu marine", "#1B2A5C"], ["Violet", "#7B3FA0"], ["Rose", "#E75A9C"], ["Fuchsia", "#C2185B"], ["Marron", "#7A4B2A"],
  ["Blanc", "#F5F1E8"], ["Gris", "#9AA0A6"], ["Noir", "#1B1B1B"],
];
const BAND_POS = ["Gauche", "Centre", "Droite", "Fleur"];
let customActive = 0;
function bandInk(hex) {
  const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  return (0.299 * r + 0.587 * g + 0.114 * b) > 150 ? "#222" : "#fff";
}
function topSvg() {
  const col = b => customBands[b] === null ? "#e6dfd0" : BAND_COLORS[customBands[b]][1];
  const flower = customBands[3] !== null ? col(3) : (customBands[2] !== null ? col(2) : "#b9b09c");
  const shape = "M30 84 Q70 62 118 38 Q150 34 174 50 Q182 66 178 84 L150 94 Q154 130 150 168 L36 168 Q32 125 30 84 Z";
  const petals = [0, 72, 144, 216, 288].map(a => `<ellipse cx="95" cy="107" rx="5.5" ry="9" transform="rotate(${a} 95 116)" fill="${flower}" stroke="rgba(0,0,0,.25)" stroke-width=".8"/>`).join("");
  return `<svg class="top-svg" viewBox="0 0 210 196" role="img" aria-label="${t("Aperçu du haut")}">
    <defs>
      <clipPath id="topClip"><path d="${shape}"/></clipPath>
      <pattern id="stitch" width="6" height="5" patternUnits="userSpaceOnUse"><rect width="6" height="5" fill="none"/><path d="M0 4.4h6" stroke="rgba(0,0,0,.16)" stroke-width="1"/><path d="M3 0v3.4" stroke="rgba(255,255,255,.14)" stroke-width="1"/></pattern>
      <linearGradient id="topShade" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".16"/><stop offset=".35" stop-color="#fff" stop-opacity=".1"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></linearGradient>
    </defs>
    <ellipse cx="105" cy="183" rx="62" ry="6" fill="rgba(0,0,0,.08)"/>
    <g clip-path="url(#topClip)">
      <rect class="top-band ${customActive === 0 ? "on" : ""}" data-band="0" x="20" y="30" width="52" height="150" fill="${col(0)}"/>
      <rect class="top-band ${customActive === 1 ? "on" : ""}" data-band="1" x="72" y="30" width="46" height="150" fill="${col(1)}"/>
      <rect class="top-band ${customActive === 2 ? "on" : ""}" data-band="2" x="118" y="30" width="70" height="150" fill="${col(2)}"/>
      <rect x="20" y="30" width="170" height="150" fill="url(#stitch)" pointer-events="none"/>
      <rect x="20" y="30" width="170" height="150" fill="url(#topShade)" pointer-events="none"/>
    </g>
    <path d="${shape}" fill="none" stroke="rgba(0,0,0,.28)" stroke-width="1.2"/>
    <g class="top-band ${customActive === 3 ? "on" : ""}" data-band="3" style="cursor:pointer">${petals}<circle cx="95" cy="116" r="4" fill="#f3e9c6" stroke="rgba(0,0,0,.25)" stroke-width=".8"/></g>
    <path d="M62 168q-2 10 2 18M138 168q2 10-2 18" stroke="${col(0)}" stroke-width="2" fill="none" stroke-linecap="round"/>
  </svg>`;
}
function bandsInner() {
  return `<div class="top-wrap">${topSvg()}</div>
  <div class="band-preview" id="bandPreview">${BAND_POS.map((pos, b) => {
    const i = customBands[b], on = customActive === b;
    const bg = i === null ? "" : `background:${BAND_COLORS[i][1]};color:${bandInk(BAND_COLORS[i][1])}`;
    return `<button type="button" class="band-seg ${on ? "on" : ""} ${i === null ? "empty" : ""}" data-band="${b}" style="${bg}"><small>${t(pos)}</small><b>${i === null ? (b === 3 ? t("Assortie") : "+") : t(BAND_COLORS[i][0])}</b></button>`;
  }).join("")}</div>
  <div class="band-hint">${t("Touche une bande (ou la fleur), puis choisis sa couleur")}</div>
  <div class="band-palette" id="bandPalette">${BAND_COLORS.map((c, i) => `<button type="button" class="pal-btn ${customBands[customActive] === i ? "active" : ""}" data-i="${i}" style="--sw:${c[1]};--ink:${bandInk(c[1])}" aria-label="${t(c[0])}" title="${t(c[0])}"><span>✓</span></button>`).join("")}</div>
  ${customBands.some(i => i !== null) ? `<button type="button" class="band-reset" id="bandReset">${t("Effacer les couleurs")}</button>` : ""}`;
}
function customBoxHtml(p) {
  return `<div class="custom-box" id="customBox">
    <div class="custom-title">${t("Personnalise ton haut")} <span class="opt-tag">${t("Personnalisable")}</span></div>
    <label class="opt-label" for="customNote">${t(p.custom.label)}</label>
    <input id="customNote" class="custom-input" type="text" maxlength="80" value="${customNote.replace(/"/g, "&quot;")}" placeholder="${t(p.custom.placeholder)}">
    <div class="custom-or"><span>${t("ou choisis tes couleurs")}</span></div>
    <div id="bandsWrap">${bandsInner()}</div>
  </div>`;
}
function customNoteValue(p) {
  const inp = document.getElementById("customNote");
  const text = ((inp && inp.value) || customNote || "").trim();
  const some = customBands.slice(0, 3).some(i => i !== null), all = customBands.slice(0, 3).every(i => i !== null);
  if (some && !all) return { err: t("Choisis les 3 couleurs (gauche, centre, droite)") };
  if (!text && !all) return { err: t("Indique un drapeau ou choisis tes couleurs") };
  const parts = [];
  if (text) parts.push(text);
  if (all) parts.push(t("Couleurs") + " (" + BAND_POS.map((pos, b) => customBands[b] === null ? null : t(pos).toLowerCase() + " : " + t(BAND_COLORS[customBands[b]][0])).filter(Boolean).join(", ") + ")");
  return { text, note: parts.join(" · ") };
}
function hasColors(p) { return p.colors && p.colors.length > 1; }
function colorImgs(p, i) { const c = p.colors && p.colors[i]; return c ? (c.imgs && c.imgs.length ? c.imgs : [c.img]) : null; }
let modalQty = 1;
let currentModalId = null;

/* ---------------- CATALOGUE (grille complète sur boutique.html, aperçu sur index.html) ---------------- */
function productCardHtml(p) {
  const cmd = p.availability === "commande";
  const nm = pTr(p).name;
  return `
    <div class="card" onclick="openProduct(${p.id})">
      <div class="card-media" style="--tone1:${p.tones[0]};--tone2:${p.tones[1]}">
        <span class="card-tag">${labelFor(p.cat)}</span>
        ${p.img ? `<img src="${p.img}" alt="${nm}" class="media-img" loading="lazy">` : iconSVG}
        <button type="button" class="card-quick" aria-label="${t("Ajouter")} ${nm} ${t("au panier")}" onclick="event.stopPropagation(); quickAdd(${p.id})"><span>${t("Ajouter")}</span><b>+</b></button>
      </div>
      <div class="card-body">
        <div class="card-line"><div class="card-name">${nm}</div><div class="card-price">${p.price} €</div></div>
        ${hasColors(p) ? `<div class="card-colors">${p.colors.map(c => `<i style="background:${c.hex}"></i>`).join("")}</div>` : ""}
        <div class="card-state ${cmd ? "is-cmd" : ""}"><i></i>${cmd ? t("Sur commande") : t("En stock")}</div>
      </div>
    </div>`;
}

let sortMode = "new";
let stockOnly = false;

function visibleProducts() {
  let list = currentFilter === "tout" ? products.slice() : products.filter(p => p.cat === currentFilter);
  if (stockOnly) list = list.filter(p => p.availability !== "commande");
  if (sortMode === "new") list.reverse();
  else list.sort((a, b) => sortMode === "asc" ? a.price - b.price : b.price - a.price);
  return list;
}

function renderGrid() {
  const grid = document.getElementById("grid");
  if (!grid) return;
  const list = visibleProducts();
  grid.classList.toggle("few", list.length < 6);
  grid.innerHTML = list.length
    ? list.map(productCardHtml).join("")
    : `<div class="grid-empty"><p>${t("Aucune pièce ne correspond à ces filtres.")}</p><button type="button" class="btn btn-outline" onclick="resetShopFilters()">${t("Tout afficher")}</button></div>`;
  const count = document.getElementById("shopCount");
  if (count) count.textContent = list.length + " " + t(list.length > 1 ? "pièces" : "pièce");
}

function resetShopFilters() {
  currentFilter = "tout"; stockOnly = false; sortMode = "new";
  const so = document.getElementById("stockOnly"), ss = document.getElementById("sortSel");
  if (so) so.checked = false; if (ss) ss.value = "new";
  document.querySelectorAll(".cat-pill").forEach(b => b.classList.toggle("active", b.dataset.cat === "tout"));
  renderGrid();
}

function updatePillCounts() {
  document.querySelectorAll(".cat-pill").forEach(b => {
    if (b.querySelector("small")) return;
    const n = b.dataset.cat === "tout" ? products.length : products.filter(p => p.cat === b.dataset.cat).length;
    b.insertAdjacentHTML("beforeend", ` <small>${n}</small>`);
  });
}

/* Rangée horizontale façon Apple : cartes qui défilent avec accroche magnétique */
function railCardHtml(p, i, all) {
  const n = String(i + 1).padStart(2, "0") + " / " + String(all.length).padStart(2, "0");
  const cmd = p.availability === "commande";
  const nm = pTr(p).name;
  return `
    <article class="rail-card" onclick="railOpen(${p.id})" style="--tone1:${p.tones[0]};--tone2:${p.tones[1]}">
      <img src="${p.img}" alt="${nm}" class="rail-img" loading="lazy" draggable="false">
      <div class="rail-top">
        <div class="rail-meta"><span class="rail-chip">${labelFor(p.cat)}</span><span class="rail-num">${n}</span></div>
        <h3>${nm}</h3>
        <div class="rail-price">${p.price} €</div>
      </div>
      <div class="rail-bottom">
        <span class="rail-state ${cmd ? "is-cmd" : ""}"><i></i>${cmd ? t("Sur commande") : t("En stock")}</span>
        <button type="button" class="rail-plus" aria-label="${t("Ajouter")} ${nm} ${t("au panier")}" onclick="event.stopPropagation(); quickAdd(${p.id})"><span>${t("Ajouter")}</span><b>+</b></button>
      </div>
    </article>`;
}
let railDragged = false;
function railOpen(id) { if (!railDragged) openProduct(id); }

function railUpdate() {
  const rail = document.getElementById("featuredGrid");
  if (!rail || !rail.clientWidth) return; // page masquée : on recalcule dès qu'elle s'affiche
  const mid = rail.getBoundingClientRect().left + rail.clientWidth / 2;
  rail.querySelectorAll(".rail-card").forEach(c => {
    const r = c.getBoundingClientRect();
    const d = Math.min(1, Math.abs(r.left + r.width / 2 - mid) / (rail.clientWidth * 0.7));
    c.style.setProperty("--k", (1 - d).toFixed(3));
  });
  const max = rail.scrollWidth - rail.clientWidth;
  const bar = document.getElementById("railBar");
  if (bar) bar.style.width = (max > 0 ? 18 + 82 * (rail.scrollLeft / max) : 100) + "%";
  const prev = document.getElementById("railPrev"), next = document.getElementById("railNext");
  if (prev) prev.disabled = rail.scrollLeft < 4;
  if (next) next.disabled = rail.scrollLeft > max - 4;
}

function initRail() {
  const rail = document.getElementById("featuredGrid");
  if (!rail || rail.dataset.init) return;
  rail.dataset.init = "1";
  const step = () => (rail.querySelector(".rail-card")?.offsetWidth || 340) + 20;
  document.getElementById("railPrev").onclick = () => rail.scrollBy({ left: -step(), behavior: "smooth" });
  document.getElementById("railNext").onclick = () => rail.scrollBy({ left: step(), behavior: "smooth" });
  let ticking = false;
  rail.addEventListener("scroll", () => {
    if (!ticking) { ticking = true; requestAnimationFrame(() => { railUpdate(); ticking = false; }); }
  }, { passive: true });
  addEventListener("resize", railUpdate);
  if ("ResizeObserver" in window) new ResizeObserver(railUpdate).observe(rail);
  rail.addEventListener("keydown", e => {
    if (e.key === "ArrowRight") { e.preventDefault(); rail.scrollBy({ left: step(), behavior: "smooth" }); }
    if (e.key === "ArrowLeft") { e.preventDefault(); rail.scrollBy({ left: -step(), behavior: "smooth" }); }
  });
  // glisser à la souris (le tactile défile déjà nativement)
  let down = false, sx = 0, sl = 0;
  rail.addEventListener("pointerdown", e => {
    if (e.pointerType !== "mouse") return;
    down = true; railDragged = false; sx = e.clientX; sl = rail.scrollLeft;
  });
  addEventListener("pointermove", e => {
    if (!down) return;
    const dx = e.clientX - sx;
    if (Math.abs(dx) > 6) { railDragged = true; rail.classList.add("dragging"); }
    if (railDragged) rail.scrollLeft = sl - dx;
  });
  addEventListener("pointerup", () => {
    if (!down) return;
    down = false; rail.classList.remove("dragging");
    setTimeout(() => { railDragged = false; }, 0);
  });
  railUpdate();
}

/* Apparition au défilement + léger effet de profondeur sur les photos */
/* Aperçu de quelques pièces (page d'accueil) : les 4 dernières ajoutées au catalogue */
/* Sélection variée : une pièce de chaque catégorie à tour de rôle, les plus récentes d'abord */
function pickFeatured(max) {
  const groups = new Map();
  products.slice().reverse().filter(p => p.img).forEach(p => {
    if (!groups.has(p.cat)) groups.set(p.cat, []);
    groups.get(p.cat).push(p);
  });
  const queues = [...groups.values()], out = [];
  while (out.length < max && queues.some(q => q.length)) {
    queues.forEach(q => { if (q.length && out.length < max) out.push(q.shift()); });
  }
  return out;
}

function renderFeatured() {
  const el = document.getElementById("featuredGrid");
  if (!el) return;
  const l = pickFeatured(8);
  el.innerHTML = l.map((p, i) => railCardHtml(p, i, l)).join("");
  initRail(); railUpdate();
}

function initCatalog() {
  const grid = document.getElementById("grid");
  const featured = document.getElementById("featuredGrid");
  const catRow = document.getElementById("catRow");
  if (!grid && !featured) return; // Page sans catalogue (histoire, contact)

  fetch("products.json")
    .then(r => r.json())
    .then(data => { products = data; updatePillCounts(); renderGrid(); renderFeatured(); })
    .catch(() => {
      const msg = '<p style="padding:40px;color:#8a8a80">' + t('Impossible de charger le catalogue pour le moment.') + '</p>';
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
  const sortSel = document.getElementById("sortSel"), stockBox = document.getElementById("stockOnly");
  if (sortSel) sortSel.addEventListener("change", () => { sortMode = sortSel.value; renderGrid(); });
  if (stockBox) stockBox.addEventListener("change", () => { stockOnly = stockBox.checked; renderGrid(); });
}

/* ---------------- MODAL PRODUIT ---------------- */
/* Galerie : p.imgs (liste) sinon p.img. Plusieurs photos = carrousel à faire glisser. */
function galleryHtml(p) {
  const optImgs = (p.options || []).map((o, k) => o.imgs && o.imgs[selectedOpts[k] || 0]).find(Boolean);
  const imgs = optImgs ? optImgs : hasColors(p) ? colorImgs(p, selectedColor) : ((p.imgs && p.imgs.length) ? p.imgs : (p.img ? [p.img] : []));
  if (!imgs.length) return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1"><circle cx="12" cy="12" r="9"/><path d="M8 13c1.6 1.6 3.6 2 4.8.8s.4-3.6-1.2-3.6-2.4 2.4-.8 4"/></svg>';
  const many = imgs.length > 1;
  return `<div class="gal">
    <div class="gal-track" id="galTrack" ${many ? 'onscroll="galUpdate()"' : ''}>
      ${imgs.map((src, i) => `<div class="gal-slide"><img src="${src}" alt="${pTr(p).name}${many ? ' – ' + t("photo") + ' ' + (i + 1) : ''}" class="media-img" ${i ? 'loading="lazy"' : ''}></div>`).join("")}
    </div>
    ${many ? `
    <button class="gal-arrow prev" onclick="galGo(-1)" aria-label="${t("Photo précédente")}">‹</button>
    <button class="gal-arrow next" onclick="galGo(1)" aria-label="${t("Photo suivante")}">›</button>
    <div class="gal-dots" id="galDots">${imgs.map((_, i) => `<span class="${i ? '' : 'on'}"></span>`).join("")}</div>` : ''}
  </div>`;
}
function galGo(d) {
  const t = document.getElementById("galTrack");
  if (t) t.scrollBy({ left: d * t.clientWidth, behavior: "smooth" });
}
function galUpdate() {
  const t = document.getElementById("galTrack");
  if (!t) return;
  const i = Math.round(t.scrollLeft / t.clientWidth);
  document.querySelectorAll("#galDots span").forEach((d, k) => d.classList.toggle("on", k === i));
}

function openProduct(id) {
  const p = products.find(x => x.id === id);
  if (!p) return;
  selectedSize = p.sizes[0];
  if (!(window._keepColor)) { selectedColor = 0; selectedOpts = (p.options || []).map(() => 0); }
  modalQty = 1;
  if (currentModalId !== id) { customNote = ""; customBands = [null, null, null, null]; customActive = 0; }
  currentModalId = id;
  const tr = pTr(p);
  document.getElementById("modalContent").innerHTML = `
    <div class="modal-topbar">
      <button class="modal-back" onclick="closeAll()" aria-label="${t("Retour à la boutique")}">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>
        ${t("Retour")}
      </button>
      <button class="modal-x" onclick="closeAll()" aria-label="${t("Fermer")}">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M6 6l12 12M18 6L6 18"/></svg>
      </button>
    </div>
    <div class="modal-scroll">
      <div class="modal-media" style="--tone1:${p.tones[0]};--tone2:${p.tones[1]}">
        <div id="galWrap">${galleryHtml(p)}</div>
      </div>
      <div class="modal-body">
        <div class="modal-cat">${labelFor(p.cat).toUpperCase()}</div>
        <div class="modal-name">${tr.name}</div>
        <div class="modal-price">${p.price} €</div>
        <div class="modal-avail">${availBadgeHtml(p)}</div>
        <p class="modal-desc">${tr.desc}</p>
        ${p.custom ? customBoxHtml(p) : ""}
      </div>
    </div>
    <div class="modal-buy">
      ${hasColors(p) ? `<div class="modal-buy-colors">
        <span class="opt-label">${t("Couleur")} : <b id="colorName">${cTr(p, selectedColor)}</b></span>
        <div class="colors" id="colorRow">
          ${p.colors.map((c, i) => `<button type="button" class="color-btn ${i === selectedColor ? 'active' : ''}" data-color="${i}" style="--sw:${c.hex}" aria-label="${cTr(p, i)}"></button>`).join("")}
        </div>
      </div>` : ""}

      ${(p.options || []).map((o, k) => `<div class="modal-buy-opt">
        <span class="opt-label">${t(o.label)}</span>
        <div class="sizes opt-row" data-opt="${k}">
          ${o.choices.map((c, i) => `<button type="button" class="size-btn opt-btn ${i === (selectedOpts[k] || 0) ? 'active' : ''}" data-i="${i}">${t(c)}</button>`).join("")}
        </div>
      </div>`).join("")}
      <div class="modal-buy-row">
        <div class="modal-buy-sizes">
          <span class="opt-label">${t("Taille")}</span>
          <div class="sizes" id="sizeRow">
            ${p.sizes.map(s => `<button class="size-btn ${s === selectedSize ? 'active' : ''}" data-size="${s}">${sizeLabel(s)}</button>`).join("")}
          </div>
        </div>
        <div class="modal-buy-price">${p.price} €</div>
      </div>
      <div class="modal-actions">
        <div class="qty">
          <button onclick="changeModalQty(-1)">−</button>
          <span id="modalQtyLabel">1</span>
          <button onclick="changeModalQty(1)">+</button>
        </div>
        <button class="btn btn-primary" style="flex:1" onclick="addToCart(${p.id})">${t("Ajouter au panier")}</button>
      </div>
    </div>
  `;
  document.getElementById("sizeRow").addEventListener("click", e => {
    const b = e.target.closest(".size-btn");
    if (!b) return;
    selectedSize = b.dataset.size;
    document.querySelectorAll("#sizeRow .size-btn").forEach(x => x.classList.remove("active"));
    b.classList.add("active");
  });
  const cbox = document.getElementById("customBox");
  if (cbox) {
    const redraw = () => { document.getElementById("bandsWrap").innerHTML = bandsInner(); };
    cbox.addEventListener("click", e => {
      const tb = e.target.closest(".top-band");
      if (tb) { customActive = +tb.dataset.band; redraw(); return; }
      const seg = e.target.closest(".band-seg");
      if (seg) { customActive = +seg.dataset.band; redraw(); return; }
      const pb = e.target.closest(".pal-btn");
      if (pb) {
        const i = +pb.dataset.i;
        customBands[customActive] = i;
        const nextEmpty = customBands.slice(0, 3).findIndex(x => x === null);
        if (nextEmpty !== -1) customActive = nextEmpty;
        redraw(); return;
      }
      if (e.target.closest("#bandReset")) { customBands = [null, null, null, null]; customActive = 0; redraw(); }
    });
    document.getElementById("customNote").addEventListener("input", e => { customNote = e.target.value; });
  }
  document.querySelectorAll(".opt-row").forEach(row => row.addEventListener("click", e => {
    const b = e.target.closest(".opt-btn");
    if (!b) return;
    selectedOpts[+row.dataset.opt] = +b.dataset.i;
    row.querySelectorAll(".opt-btn").forEach(x => x.classList.toggle("active", x === b));
    if (p.options.some(o => o.imgs)) document.getElementById("galWrap").innerHTML = galleryHtml(p);
    const at = p.options[+row.dataset.opt].at, tr = document.getElementById("galTrack");
    if (at && tr) tr.scrollTo({ left: (at[+b.dataset.i] || 0) * tr.clientWidth, behavior: "smooth" });
  }));
  const cr = document.getElementById("colorRow");
  if (cr) cr.addEventListener("click", e => {
    const b = e.target.closest(".color-btn");
    if (!b) return;
    selectedColor = +b.dataset.color;
    document.querySelectorAll(".color-btn").forEach(x => x.classList.toggle("active", x === b));
    document.getElementById("colorName").textContent = cTr(p, selectedColor);
    document.getElementById("galWrap").innerHTML = galleryHtml(p);
  });
  document.getElementById("modalOverlay")?.classList.add("show");
  const g = document.getElementById("gallery");
  if (g) g.addEventListener("scroll", () => {
    const i = Math.round(g.scrollLeft / g.clientWidth);
    document.querySelectorAll("#gDots span").forEach((d, k) => d.classList.toggle("on", k === i));
    document.getElementById("gCount").textContent = (i + 1) + " / " + g.children.length;
  }, { passive: true });
}
function galleryGo(d) {
  const g = document.getElementById("gallery");
  if (g) g.scrollBy({ left: d * g.clientWidth, behavior: "smooth" });
}
function changeModalQty(delta) {
  modalQty = Math.max(1, modalQty + delta);
  document.getElementById("modalQtyLabel").textContent = modalQty;
}

/* ---------------- PANIER : actions ---------------- */
function quickAdd(id) {
  const p = products.find(x => x.id === id);
  if (!p) return;
  if (p.custom) { openProduct(id); return; }
  selectedOpts = (p.options || []).map(() => 0);
  selectedSize = p.sizes[0];
  selectedColor = 0;
  addToCart(id, 1, true);
}
function addToCart(id, qty, silent) {
  const p = products.find(x => x.id === id);
  if (!p) return;
  qty = qty || modalQty;
  const size = selectedSize;
  const color = hasColors(p) ? selectedColor : null;
  let note = "";
  if (p.custom) {
    const r = customNoteValue(p);
    if (r.err) { showToast(r.err); const bx = document.getElementById("customBox"); if (bx) bx.scrollIntoView({ behavior: "smooth", block: "center" }); return; }
    note = r.note; customNote = r.text;
  }
  const opts = (p.options || []).length ? selectedOpts.slice(0, p.options.length) : null;
  const optsKey = opts ? JSON.stringify(opts) : "";
  const existing = cart.find(c => c.id === id && c.size === size && (c.color ?? null) === color && (c.note || "") === note && (c.opts ? JSON.stringify(c.opts) : "") === optsKey);
  if (existing) { existing.qty += qty; }
  else { cart.push({ ...p, size, color, note, opts, qty, ...(color !== null ? { img: colorImgs(p, color)[0] } : {}) }); }
  saveCart();
  updateCartCount();
  renderDrawer();
  if (!silent) closeAll();
  showCartToast(color !== null ? { ...p, img: colorImgs(p, color)[0] } : p, size, qty, color, opts);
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
    itemsEl.innerHTML = `<div class="drawer-empty">${t("Ton panier est encore vide.")}<br>${t("Va choisir une pièce faite pour toi")} ♥</div>`;
    footEl.innerHTML = "";
    return;
  }
  itemsEl.innerHTML = cart.map((c, i) => `
    <div class="drawer-item">
      <div class="di-media" style="--tone1:${c.tones[0]};--tone2:${c.tones[1]}">${c.img ? `<img src="${c.img}" alt="${pTr(c).name}" class="media-img">` : iconSVG}</div>
      <div class="di-info">
        <div class="di-name">${pTr(c).name}</div>
        <div class="di-meta">${c.color != null ? cTr(c, c.color) + " · " : ""}${c.opts ? optsText(c, c.opts) + " · " : ""}${t("Taille")} ${sizeLabel(c.size)}${c.note ? " · " + t("Personnalisation") + " : " + escapeHtmlToast(c.note) : ""}</div>
        <div class="di-row">
          <div class="qty">
            <button onclick="changeQty(${i},-1)">−</button>
            <span>${c.qty}</span>
            <button onclick="changeQty(${i},1)">+</button>
          </div>
          <button class="di-remove" onclick="removeItem(${i})">${t("retirer")}</button>
        </div>
      </div>
    </div>
  `).join("");
  const subtotal = cart.reduce((s, c) => s + c.price * c.qty, 0);
  footEl.innerHTML = `
    <div class="subtotal-row"><span>${t("Sous-total")}</span><strong>${subtotal} €</strong></div>
    <button class="btn btn-primary btn-wa" onclick="checkout()">${t("Commander sur WhatsApp")}</button>
    <div class="drawer-note">${t("Livraison et paiement confirmés sur WhatsApp")}</div>
  `;
}
/* Commande : ouvre WhatsApp avec le message déjà écrit (articles, tailles, quantités, total).
   Le client n'a plus qu'à appuyer sur « Envoyer ». */
function waMessage() {
  const eur = (n) => fmtEur(n);
  const lines = cart.map(c => `• ${pTr(c).name} (${c.color != null ? cTr(c, c.color) + ", " : ""}${c.opts ? optsText(c, c.opts) + ", " : ""}${t("Taille")} ${sizeLabel(c.size)}${c.note ? ", " + t("Personnalisation") + " : " + c.note : ""}) × ${c.qty} — ${eur(c.price * c.qty)}${c.availability === "commande" ? " [" + t("Sur commande") + "]" : ""}`);
  const total = cart.reduce((s, c) => s + c.price * c.qty, 0);
  return [
    t("Bonjour Croscha Crochet 👋 Je souhaite passer commande :"), "",
    ...lines, "",
    t("Sous-total :") + " " + eur(total),
    t("Livraison : à confirmer avec toi"), "",
    t("Mon prénom :") + " ",
    t("Mon adresse de livraison :") + " ",
  ].join("\n");
}
function checkout() {
  if (!cart.length) return;
  const num = WHATSAPP_NUMBER.replace(/\D/g, "");
  if (!num) {
    // Pas encore de numéro WhatsApp : la commande part par e-mail pour ne rien perdre.
    window.location.href = "mailto:contact@crochetcroscha.com?subject=" + encodeURIComponent("Commande Croscha Crochet") + "&body=" + encodeURIComponent(waMessage());
    return;
  }
  window.open("https://wa.me/" + num + "?text=" + encodeURIComponent(waMessage()), "_blank", "noopener");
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
function showCartToast(product, size, qty, color, opts) {
  const box = document.getElementById("toast");
  if (!box) return;
  const safeName = escapeHtmlToast(pTr(product).name);
  const media = product.img
    ? `<img src="${product.img}" alt="${safeName}" class="cart-toast-img">`
    : `<div class="cart-toast-img cart-toast-img--empty">${iconSVG}</div>`;
  box.innerHTML = `
    ${media}
    <div class="cart-toast-info">
      <strong>${t("Ajouté au panier ✓")}</strong>
      <span>${safeName}${color != null ? " · " + escapeHtmlToast(cTr(product, color)) : ""}${opts ? " · " + escapeHtmlToast(optsText(product, opts)) : ""} · ${t("Taille")} ${sizeLabel(size)}${qty > 1 ? ` · x${qty}` : ""}</span>
    </div>
    <button type="button" class="cart-toast-btn" onclick="openCart()">${t("Voir le panier")}</button>
  `;
  box.classList.add("show", "cart-toast");
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => {
    box.classList.remove("show");
    setTimeout(() => box.classList.remove("cart-toast"), 300);
  }, 4500);
}
function escapeHtmlToast(str) {
  const d = document.createElement("div");
  d.textContent = str;
  return d.innerHTML;
}

/* Inscription newsletter (page contact) */
function newsletterSubmit(form) {
  const m = form.querySelector("input").value;
  window.location.href = "mailto:contact@crochetcroscha.com?subject=" + encodeURIComponent(t("Inscription à la newsletter")) +
    "&body=" + encodeURIComponent(t("Bonjour, je souhaite recevoir les nouveautés Croscha Crochet à cette adresse :") + " " + m);
  showToast(t("Ton application mail s’ouvre : envoie le message pour confirmer ton inscription ♥"));
  form.reset();
}

/* Changement de langue : on redessine tout ce qui est généré par JavaScript */
(window.langHooks = window.langHooks || []).push(() => {
  if (products.length) {
    renderGrid(); renderFeatured();
    const so = document.getElementById("stockOnly");
  }
  if (document.getElementById("modalOverlay")?.classList.contains("show") && currentModalId != null) {
    const keep = selectedSize, q = modalQty;
    const keepOpts = selectedOpts.slice(); window._keepColor = true; openProduct(currentModalId); window._keepColor = false; selectedOpts = keepOpts; document.querySelectorAll('.opt-row').forEach(row => row.querySelectorAll('.opt-btn').forEach(x => x.classList.toggle('active', +x.dataset.i === (selectedOpts[+row.dataset.opt] || 0)))); selectedSize = keep; modalQty = q;
    document.querySelectorAll("#sizeRow .size-btn").forEach(x => x.classList.toggle("active", x.dataset.size === keep));
    const ql = document.getElementById("modalQtyLabel"); if (ql) ql.textContent = q;
  }
  renderDrawer();
});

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
