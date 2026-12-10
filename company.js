/* =================================
   MY DELIVERY - company profile page
   company.html?id=SELLER_ID
   Data: Firestore users/{id} (seller profile) + products where sellerId == id
================================= */

import {
  db, $, tr, escapeHTML, safeImage, svgIcon, categoryOf, categoryName,
  CATEGORIES, companyNameOfUser, initChrome, watchSession,
  renderProductCard, updateCartBadge, getSession
} from "./common.js";
import {
  doc, getDoc, collection, query, where, onSnapshot
} from "https://www.gstatic.com/firebasejs/13.3.0/firebase-firestore.js";

const PAGE_SIZE = 24;
const sellerId = (new URLSearchParams(location.search).get("id") || "").trim();

let profile = null;      // users/{id} data, or null when it cannot be read
let products = [];
let productsLoaded = false;
let productsFailed = false;
let shown = PAGE_SIZE;

function timeValue(p) {
  const t = p.createdAt;
  if (!t) return 0;
  if (typeof t.toMillis === "function") return t.toMillis();
  const n = new Date(t).getTime();
  return Number.isFinite(n) ? n : 0;
}

function currentName() {
  const fromProfile = profile ? companyNameOfUser(profile) : "";
  if (fromProfile) return fromProfile;
  const withName = products.find(p => p.sellerName);
  return withName ? withName.sellerName : "";
}

function companyTypeLabel() {
  const raw = (profile && (profile.companyType || profile.businessCategory || profile.businessType || profile.business)) || "";
  if (!raw) return "";
  const key = String(raw).toLowerCase().trim();
  const cat = CATEGORIES.find(c => c.id === key);
  return cat ? categoryName(cat) : String(raw).replace(/[_-]/g, " ");
}

function memberSince() {
  const t = profile && profile.createdAt;
  if (!t) return "";
  const date = typeof t.toDate === "function" ? t.toDate() : new Date(t);
  if (Number.isNaN(date.getTime())) return "";
  return String(date.getFullYear());
}

function renderHeader() {
  const name = currentName();
  const hero = $("companyHero");

  if (!name && !profile) {
    hero.classList.add("hidden");
    return;
  }

  hero.classList.remove("hidden");
  document.title = `MY DELIVERY | ${name || tr("company")}`;

  const cover = safeImage(profile && profile.coverPhoto);
  const photo = safeImage(profile && (profile.photoURL || profile.photo || profile.photoUrl));
  const description = profile && (profile.description || profile.bio) || "";
  const type = companyTypeLabel();
  const since = memberSince();
  const session = getSession();
  const isOwner = !!session.user && session.user.uid === sellerId;

  $("companyCover").innerHTML = cover ? `<img src="${escapeHTML(cover)}" alt="">` : "";
  $("companyAvatar").innerHTML = photo
    ? `<img src="${escapeHTML(photo)}" alt="${escapeHTML(name)}">`
    : svgIcon("store");
  $("companyName").textContent = name || tr("company");

  const meta = [];
  if (type) meta.push(`<span>${escapeHTML(type)}</span>`);
  if (productsLoaded) meta.push(`<span>${products.length} ${escapeHTML(tr("productsCount"))}</span>`);
  if (since) meta.push(`<span>${escapeHTML(tr("memberSince"))} ${escapeHTML(since)}</span>`);
  $("companyMeta").innerHTML = meta.join("");

  const about = $("companyAbout");
  about.textContent = description || tr("noDescription");
  about.classList.toggle("muted", !description);

  /* Only the owner of this company sees the manage button */
  $("manageBtn").classList.toggle("hidden", !isOwner);
}

function renderProducts() {
  const grid = $("grid");
  const more = $("loadMore");

  if (productsFailed) {
    grid.innerHTML = `<div class="empty">${escapeHTML(tr("loadingError"))}</div>`;
    more.classList.add("hidden");
    return;
  }

  if (!productsLoaded) return;

  const search = $("searchInput").value.trim().toLowerCase();

  const list = products
    .filter(p => {
      if (!search) return true;
      const words = [p.name, p.title, p.description, p.category]
        .filter(Boolean).join(" ").toLowerCase();
      return words.includes(search);
    })
    .sort((a, b) => timeValue(b) - timeValue(a));

  $("productCount").textContent = String(list.length);
  grid.innerHTML = "";

  if (!list.length) {
    grid.innerHTML = `<div class="empty">${escapeHTML(tr("noProducts"))}</div>`;
    more.classList.add("hidden");
    return;
  }

  list.slice(0, shown).forEach(p => grid.appendChild(renderProductCard(p, { linkCompany: false })));
  more.classList.toggle("hidden", list.length <= shown);
}

function renderAll() {
  renderHeader();
  renderProducts();
}

function showNotFound() {
  $("companyHero").classList.add("hidden");
  $("productsSection").classList.add("hidden");
  $("notFound").classList.remove("hidden");
  $("notFound").textContent = tr("companyNotFound");
}

async function loadProfile() {
  try {
    const snap = await getDoc(doc(db, "users", sellerId));

    if (snap.exists()) {
      const data = snap.data();

      /* Only seller (or admin-owned) profiles are public company pages */
      if (data.blocked === true) {
        profile = null;
        $("unavailable").classList.remove("hidden");
        $("unavailable").textContent = tr("unavailable");
        $("productsSection").classList.add("hidden");
        $("companyHero").classList.add("hidden");
        return;
      }

      profile = data;
    }
  } catch (error) {
    /* Rules may not allow reading other users: fall back to product data */
    console.warn("Company profile:", error);
    profile = null;
  }

  renderAll();
}

$("searchInput").oninput = () => {
  shown = PAGE_SIZE;
  renderProducts();
};

$("loadMore").onclick = () => {
  shown += PAGE_SIZE;
  renderProducts();
};

initChrome(renderAll);

watchSession(() => {
  updateCartBadge();
  renderAll();
});

if (!sellerId) {
  showNotFound();
} else {
  loadProfile();

  const q = query(collection(db, "products"), where("sellerId", "==", sellerId));

  onSnapshot(q, snapshot => {
    products = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
    productsLoaded = true;
    productsFailed = false;

    /* Nothing to show: no readable profile and no products */
    if (!profile && !products.length) {
      showNotFound();
      return;
    }

    renderAll();
  }, error => {
    console.error("Company products:", error);
    productsFailed = true;
    renderProducts();
  });
}

window.addEventListener("pageshow", updateCartBadge);
