// ======================
// UTILIDADES
// ======================
function qs(sel, root = document) { return root.querySelector(sel); }
function qsa(sel, root = document) { return Array.from(root.querySelectorAll(sel)); }

function escapeHTML(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function setActiveNav(pageKey) {
  qsa(".nav-link").forEach(a => a.classList.remove("active"));
  const el = qs(`.nav-link[data-page="${pageKey}"]`);
  if (el) el.classList.add("active");
}

function showOnlySection(sectionId) {
  qsa(".page-section").forEach(p => p.classList.remove("active"));
  const target = document.getElementById(sectionId);
  if (target) target.classList.add("active");
  window.scrollTo(0, 0);
}

function removeHash() {
  return window.location.href.split("#")[0];
}

// ======================
// NAVEGACIÓN (unificado)
// ======================
function goToHome() {
  showOnlySection("home-page");
  setActiveNav("home");
  history.replaceState(null, "", removeHash());
  applyHomeView();
}

function goToAbout() {
  showOnlySection("about-page");
  setActiveNav("about");
  history.replaceState(null, "", removeHash());
}

function goToContact() {
  showOnlySection("contact-page");
  setActiveNav("contact");
  history.replaceState(null, "", removeHash());
}

function goToArticle(articleId) {
  showOnlySection(articleId);
  setActiveNav("home");
  history.replaceState(null, "", `#${articleId}`);
  const id = articleId.replace("article", "");
  updateReactionUI(id);
  loadComments(id);
  updateFavUI();
}

function scrollToCriticas() {
  const el = document.getElementById("criticas");
  if (el) el.scrollIntoView({ behavior: "smooth" });
}

function showPage(page) {
  if (page === "home") return goToHome();
  if (page === "about") return goToAbout();
  if (page === "contact") return goToContact();
  return goToHome();
}

// ======================
// TEMA OSCURO
// ======================
function toggleTheme() {
  const isDark = document.body.classList.contains("dark");
  document.body.classList.toggle("dark", !isDark);
  localStorage.setItem("r3-theme", isDark ? "light" : "dark");
  const btn = document.getElementById("theme-toggle");
  if (btn) btn.textContent = isDark ? "🌙" : "☀️";
}

// ======================
// MENÚ ⋮ (FILTRO/ORDEN)
// ======================
function toggleMoreMenu(e) {
  e?.stopPropagation();
  const panel = qs("#more-panel");
  if (!panel) return;
  panel.classList.toggle("open");
  panel.setAttribute("aria-hidden", panel.classList.contains("open") ? "false" : "true");
}

function closeMoreMenu() {
  const panel = qs("#more-panel");
  if (!panel) return;
  panel.classList.remove("open");
  panel.setAttribute("aria-hidden", "true");
}

document.addEventListener("click", (e) => {
  const menu = qs(".more-menu");
  if (!menu) return;
  if (!menu.contains(e.target)) closeMoreMenu();
});

function setFilterMode(mode) {
  localStorage.setItem("r3-filter", mode); // all | favs
  applyHomeView();
  closeMoreMenu();
}

function setSortMode(mode) {
  localStorage.setItem("r3-sort", mode); // new | old
  applyHomeView();
  closeMoreMenu();
}

function clearLocalData() {
  const keys = Object.keys(localStorage);
  keys.forEach(k => {
    if (
      k === "r3-favs" ||
      k === "r3-theme" ||
      k === "r3-filter" ||
      k === "r3-sort" ||
      k.startsWith("r3-comments-") ||
      k.startsWith("r3-reactions-")
    ) localStorage.removeItem(k);
  });

  // defaults
  localStorage.setItem("r3-filter", "all");
  localStorage.setItem("r3-sort", "new");
  localStorage.setItem("r3-theme", "light");

  // aplica tema a UI
  document.body.classList.remove("dark");
  const btn = document.getElementById("theme-toggle");
  if (btn) btn.textContent = "🌙";

  applyHomeView();
  updateFavUI();
  updateAllReactionsForCards();
  for (let i = 1; i <= 52; i++) loadComments(String(i));

  alert("Datos locales borrados ✅");
  closeMoreMenu();
}

// ======================
// HOME: aplicar filtro + orden
// ======================
function applyHomeView() {
  const filter = localStorage.getItem("r3-filter") || "all";
  const sort = localStorage.getItem("r3-sort") || "new";

  const filterPill = qs("#filter-pill");
  const sortPill = qs("#sort-pill");
  if (filterPill) filterPill.textContent = (filter === "favs") ? "Filtro: Favoritos" : "Filtro: Todo";
  if (sortPill) sortPill.textContent = (sort === "old") ? "Orden: Más antiguo" : "Orden: Más reciente";

  sortCards(sort);
  filterCards(filter);
  updateFavUI();
  updateAllReactionsForCards();
}

function sortCards(mode) {
  const grid = qs("#cards-grid");
  if (!grid) return;
  const cards = qsa(".news-card", grid);

  cards.sort((a, b) => {
    const da = a.getAttribute("data-date") || "";
    const db = b.getAttribute("data-date") || "";
    if (mode === "old") return da.localeCompare(db);
    return db.localeCompare(da);
  });

  cards.forEach(c => grid.appendChild(c));
}

function filterCards(mode) {
  const favs = JSON.parse(localStorage.getItem("r3-favs") || "[]");
  const cards = qsa(".news-card");
  let visible = 0;

  cards.forEach(card => {
    const id = String(card.getAttribute("data-article") || "");
    const isFav = favs.includes(id);
    const show = (mode === "favs") ? isFav : true;
    card.style.display = show ? "" : "none";
    if (show) visible++;
  });

  const empty = qs("#empty-favs");
  if (empty) empty.style.display = (mode === "favs" && visible === 0) ? "block" : "none";
}

// ======================
// FAVORITOS
// ======================
function toggleFav(id) {
  const favs = JSON.parse(localStorage.getItem("r3-favs") || "[]");
  const sid = String(id);
  const idx = favs.indexOf(sid);

  if (idx >= 0) favs.splice(idx, 1);
  else favs.push(sid);

  localStorage.setItem("r3-favs", JSON.stringify(favs));
  updateFavUI();

  const filter = localStorage.getItem("r3-filter") || "all";
  if (filter === "favs") filterCards("favs");
}

function updateFavUI() {
  const favs = JSON.parse(localStorage.getItem("r3-favs") || "[]");

  qsa(".fav-btn").forEach(btn => {
    const id = btn.getAttribute("data-article");
    const isFav = favs.includes(String(id));
    btn.classList.toggle("active", isFav);
    btn.textContent = isFav ? "★" : "☆";
  });

  qsa(".fav-btn-article").forEach(btn => {
    const id = btn.getAttribute("data-article");
    const isFav = favs.includes(String(id));
    btn.classList.toggle("active", isFav);
    btn.textContent = isFav ? "⭐ Guardado" : "⭐ Guardar";
  });
}

// ======================
// COMENTARIOS
// ======================
function submitComment(e, articleId) {
  e.preventDefault();

  const nameEl = document.getElementById(`name-${articleId}`);
  const commentEl = document.getElementById(`comment-${articleId}`);
  if (!nameEl || !commentEl) return;

  const name = nameEl.value.trim();
  const comment = commentEl.value.trim();
  if (!name || !comment) return;

  const comments = JSON.parse(localStorage.getItem(`r3-comments-${articleId}`) || "[]");

  const newComment = {
    id: Date.now(),
    name,
    comment,
    date: new Date().toLocaleDateString("es-GT")
  };

  comments.unshift(newComment);
  localStorage.setItem(`r3-comments-${articleId}`, JSON.stringify(comments));

  nameEl.value = "";
  commentEl.value = "";

  loadComments(articleId);
  alert("Comentario publicado exitosamente ✅");
}

function loadComments(articleId) {
  const comments = JSON.parse(localStorage.getItem(`r3-comments-${articleId}`) || "[]");
  const list = document.getElementById(`comments-list-${articleId}`);
  const countEl = document.getElementById(`comment-count-${articleId}`);
  const counter = qs(`.comment-counter[data-article="${articleId}"]`);

  if (!list) return;

  if (comments.length === 0) {
    list.innerHTML = '<div class="no-comments">Sé el primero en comentar</div>';
  } else {
    list.innerHTML = comments.map(c => `
      <div class="comment">
        <div class="comment-header">
          <span class="comment-author">${escapeHTML(c.name)}</span>
          <span class="comment-date">${escapeHTML(c.date)}</span>
          <button class="delete-comment" type="button" onclick="deleteComment('${articleId}', ${c.id})">×</button>
        </div>
        <div class="comment-text">${escapeHTML(c.comment)}</div>
      </div>
    `).join("");
  }

  if (countEl) countEl.textContent = String(comments.length);
  if (counter) counter.textContent = String(comments.length);
}

function deleteComment(articleId, commentId) {
  const comments = JSON.parse(localStorage.getItem(`r3-comments-${articleId}`) || "[]");
  const filtered = comments.filter(c => c.id !== commentId);
  localStorage.setItem(`r3-comments-${articleId}`, JSON.stringify(filtered));
  loadComments(articleId);
}

// ======================
// REACCIONES
// ======================
function toggleReaction(articleId, type) {
  const key = `r3-reactions-${articleId}`;
  const reactions = JSON.parse(localStorage.getItem(key) || '{"likes":0,"dislikes":0,"user":""}');
  const userReaction = reactions.user;

  if (userReaction === type) {
    if (type === "like") reactions.likes = Math.max(0, reactions.likes - 1);
    else reactions.dislikes = Math.max(0, reactions.dislikes - 1);
    reactions.user = "";
  } else if (userReaction) {
    if (userReaction === "like") {
      reactions.likes = Math.max(0, reactions.likes - 1);
      reactions.dislikes++;
    } else {
      reactions.dislikes = Math.max(0, reactions.dislikes - 1);
      reactions.likes++;
    }
    reactions.user = type;
  } else {
    if (type === "like") reactions.likes++;
    else reactions.dislikes++;
    reactions.user = type;
  }

  localStorage.setItem(key, JSON.stringify(reactions));
  updateReactionUI(articleId);
  updateReactionCountersOnCard(articleId);
}

function updateReactionUI(articleId) {
  const reactions = JSON.parse(localStorage.getItem(`r3-reactions-${articleId}`) || '{"likes":0,"dislikes":0,"user":""}');

  const likeCountEl = document.getElementById(`like-count-${articleId}`);
  const dislikeCountEl = document.getElementById(`dislike-count-${articleId}`);

  const likeBtns = qsa(`#article${articleId} .reaction-btn.like`);
  const dislikeBtns = qsa(`#article${articleId} .reaction-btn.dislike`);

  if (likeCountEl) likeCountEl.textContent = String(reactions.likes);
  if (dislikeCountEl) dislikeCountEl.textContent = String(reactions.dislikes);

  likeBtns.forEach(btn => btn.classList.toggle("active", reactions.user === "like"));
  dislikeBtns.forEach(btn => btn.classList.toggle("active", reactions.user === "dislike"));
}

function updateReactionCountersOnCard(articleId) {
  const reactions = JSON.parse(localStorage.getItem(`r3-reactions-${articleId}`) || '{"likes":0,"dislikes":0,"user":""}');
  const cardLike = qs(`.like-counter[data-article="${articleId}"]`);
  const cardDislike = qs(`.dislike-counter[data-article="${articleId}"]`);
  if (cardLike) cardLike.textContent = String(reactions.likes);
  if (cardDislike) cardDislike.textContent = String(reactions.dislikes);
}

function updateAllReactionsForCards() {
  for (let i = 1; i <= 52; i++) updateReactionCountersOnCard(String(i));
}

// ======================
// COPIAR ENLACE
// ======================
function copyLink(articleId) {
  const base = window.location.href.split("#")[0];
  const url = `${base}#${articleId}`;

  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(url).then(() => {
      alert("Enlace copiado al portapapeles ✅");
    }).catch(() => fallbackCopy(url));
  } else {
    fallbackCopy(url);
  }
}

function fallbackCopy(text) {
  const ta = document.createElement("textarea");
  ta.value = text;
  document.body.appendChild(ta);
  ta.select();
  ta.setSelectionRange(0, ta.value.length);
  document.execCommand("copy");
  ta.remove();
  alert("Enlace copiado ✅");
}

// ======================
// INICIALIZACIÓN
// ======================
window.addEventListener("DOMContentLoaded", () => {
  // tema
  const theme = localStorage.getItem("r3-theme") || "light";
  document.body.classList.toggle("dark", theme === "dark");
  const btn = document.getElementById("theme-toggle");
  if (btn) btn.textContent = theme === "dark" ? "☀️" : "🌙";

  // defaults filtro/orden
  if (!localStorage.getItem("r3-filter")) localStorage.setItem("r3-filter", "all");
  if (!localStorage.getItem("r3-sort")) localStorage.setItem("r3-sort", "new");

  // cargar comments + UI
  for (let i = 1; i <= 52; i++) {
    loadComments(String(i));
    updateReactionUI(String(i));
  }

  updateAllReactionsForCards();
  updateFavUI();

  // hash navigation
  const hash = (window.location.hash || "").replace("#", "").trim();
  for (let i = 1; i <= 52; i++) {
    if (hash === `article${i}`) return goToArticle(`article${i}`);
  }

  // vista normal
  applyHomeView();
});

function scrollToCriticas() {
  document.querySelectorAll('.page-section').forEach(function(section) {
    section.classList.remove('active');
  });

  document.querySelectorAll('.nav-link').forEach(function(link) {
    link.classList.remove('active');
  });

  document.getElementById('home-page').classList.add('active');

  const homeLink = document.querySelector('.nav-link[data-page="home"]');
  if (homeLink) {
    homeLink.classList.add('active');
  }

  setTimeout(function() {
    const destino = document.getElementById('ultimas-criticas');
    if (destino) {
      destino.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
      });
    }
  }, 80);
}