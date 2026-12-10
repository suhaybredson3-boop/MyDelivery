/* =================================
   MY DELIVERY - category page logic
   Works for category.html?c=ID and for food.html, electronics.html, ...
================================= */

import {
  db, $, CATEGORIES, tr, categoryName, categoryOf, escapeHTML,
  initChrome, watchSession, renderProductCard, renderCategoryNav,
  updateCartBadge
} from "./common.js";
import {
  collection, query, orderBy, limit, onSnapshot
} from "https://www.gstatic.com/firebasejs/13.3.0/firebase-firestore.js";

const PAGE_SIZE = 24;

const params = new URLSearchParams(location.search);
const categoryId = window.CATEGORY_ID || params.get("c") || "";
const category = CATEGORIES.find(c => c.id === categoryId);

let allProducts = [];
let shown = PAGE_SIZE;
let loaded = false;
let failed = false;

$("searchInput").value = params.get("q") || "";

function matches(p, search) {
  if (!search) return true;
  const words = [p.name, p.title, p.description, p.sellerName]
    .filter(Boolean).join(" ").toLowerCase();
  return words.includes(search);
}

function render() {
  const grid = $("grid");
  const more = $("loadMore");

  if (!category) {
    $("catTitle").textContent = "";
    grid.innerHTML = `<div class="empty">${escapeHTML(tr("categoryNotFound"))}</div>`;
    more.classList.add("hidden");
    return;
  }

  $("catTitle").textContent = categoryName(category);
  document.title = `MY DELIVERY | ${categoryName(category)}`;
  renderCategoryNav($("catNav"), category.id);

  if (failed) {
    grid.innerHTML = `<div class="empty">${escapeHTML(tr("loadingError"))}</div>`;
    more.classList.add("hidden");
    return;
  }

  if (!loaded) return;

  const search = $("searchInput").value.trim().toLowerCase();
  const list = allProducts.filter(p => categoryOf(p) === category.id && matches(p, search));

  $("catCount").textContent = String(list.length);
  grid.innerHTML = "";

  if (!list.length) {
    grid.innerHTML = `<div class="empty">${escapeHTML(tr("noProducts"))}</div>`;
    more.classList.add("hidden");
    return;
  }

  list.slice(0, shown).forEach(p => grid.appendChild(renderProductCard(p)));
  more.classList.toggle("hidden", list.length <= shown);
}

$("searchInput").oninput = () => {
  shown = PAGE_SIZE;
  render();
};

$("loadMore").onclick = () => {
  shown += PAGE_SIZE;
  render();
};

initChrome(render);
renderCategoryNav($("catNav"), category ? category.id : "");

watchSession(() => {
  updateCartBadge();
  render();
});

if (category) {
  const q = query(collection(db, "products"), orderBy("createdAt", "desc"), limit(500));

  onSnapshot(q, snapshot => {
    allProducts = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
    loaded = true;
    failed = false;
    render();
  }, error => {
    console.error("Products:", error);
    failed = true;
    render();
  });
} else {
  render();
}

window.addEventListener("pageshow", updateCartBadge);
