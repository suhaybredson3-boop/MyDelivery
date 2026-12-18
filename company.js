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
  doc, getDoc, setDoc, deleteDoc, collection, query, where, onSnapshot, serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.3.0/firebase-firestore.js";

const PAGE_SIZE = 24;
const sellerId = (new URLSearchParams(location.search).get("id") || "").trim();

let profile = null;      // users/{id} data, or null when it cannot be read
let products = [];
let productsLoaded = false;
let productsFailed = false;
let shown = PAGE_SIZE;
const SVG_OPEN = '<svg viewBox="0 0 24 24" aria-hidden="true">';
const ICON_PLUS = SVG_OPEN + '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6M22 11h-6"/></svg>';
const ICON_CHECK = SVG_OPEN + '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="m16 11 2 2 4-4"/></svg>';
const ICON_USERS = SVG_OPEN + '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/></svg>';
let isFollowing = false;
let isFollowBack = false;
let followersCount = null;   /* only the company owner may read its followers */
let followBusy = false;
let unsubFollow = null;
let unsubFollowBack = null;
let unsubFollowers = null;
let followWatchedFor = "";
let publicStatsUnsubs = [];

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
  document.title = `MATAAN ONLINE MALL | ${name || tr("company")}`;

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
    : `<img src="logo.svg" alt="MATAAN ONLINE MALL" class="brand-profile-logo">`;
  $("companyName").textContent = name || tr("company");

  const meta = [];
  if (type) meta.push(`<span>${escapeHTML(type)}</span>`);
  if (since) meta.push(`<span>${escapeHTML(tr("memberSince"))} ${escapeHTML(since)}</span>`);
  $("companyMeta").innerHTML = meta.join("");

  const about = $("companyAbout");
  about.textContent = description || tr("noDescription");
  about.classList.toggle("muted", !description);

  /* Only the owner of this company sees the manage button */
  $("manageBtn").classList.toggle("hidden", !isOwner);
  renderFollow();
}

/* ---------- Follow / followers (Firestore: follows/{followerId_sellerId}) ---------- */
function renderFollow() {
  const session = getSession();
  const user = session.user;
  const isOwner = !!user && user.uid === sellerId;
  const targetIsSeller = !!profile && (profile.role === "seller" || profile.accountType === "seller");
  const canFollow = !!user && !isOwner && targetIsSeller && ["buyer", "seller"].includes(session.role);
  const btn = $("followBtn");
  const followLabel = isFollowing ? tr("unfollow") : (isFollowBack && session.role === "seller" ? tr("followBack") : tr("follow"));
  btn.classList.toggle("hidden", !canFollow);
  btn.classList.toggle("following", isFollowing);
  btn.setAttribute("aria-pressed", String(isFollowing));
  btn.innerHTML = (isFollowing ? ICON_CHECK : ICON_PLUS) + `<span>${escapeHTML(followLabel)}</span>`;
  btn.disabled = followBusy;

  const messageBtn = $("messageBtn");
  if (messageBtn) {
    const canMessage = !!user && !isOwner && ["buyer", "seller"].includes(session.role) && isFollowing;
    messageBtn.classList.toggle("hidden", !canMessage);
    messageBtn.disabled = followBusy;
    messageBtn.textContent = tr("message");
  }

  const info = $("followersInfo");
  const showCount = followersCount !== null;
  info.classList.toggle("hidden", !showCount);
  if (showCount) info.innerHTML = `${ICON_USERS}<span>${escapeHTML(tr("followers"))}: ${followersCount}</span>`;
}

function watchPublicStats() {
  publicStatsUnsubs.forEach(unsub => unsub());
  publicStatsUnsubs = [];
  if (!sellerId) return;

  const stats = [
    { field: "sellerId", id: "companyFollowersCount" },
    { field: "followerId", id: "companyFollowingCount" }
  ];
  for (const item of stats) {
    const stop = onSnapshot(
      query(collection(db, "follows"), where(item.field, "==", sellerId)),
      snap => { $(item.id).textContent = String(snap.size); },
      error => console.warn("Public seller stats:", error)
    );
    publicStatsUnsubs.push(stop);
  }

  const stopOrders = onSnapshot(
    query(collection(db, "orders"), where("sellerId", "==", sellerId)),
    snap => { $("companyOrdersCount").textContent = String(snap.size); },
    error => console.warn("Seller order count:", error)
  );
  publicStatsUnsubs.push(stopOrders);
}

function watchFollows() {
  const user = getSession().user;
  const key = user ? user.uid : "";
  if (key === followWatchedFor) return;
  followWatchedFor = key;
  if (unsubFollow) { unsubFollow(); unsubFollow = null; }
  if (unsubFollowBack) { unsubFollowBack(); unsubFollowBack = null; }
  if (unsubFollowers) { unsubFollowers(); unsubFollowers = null; }
  isFollowing = false;
  isFollowBack = false;
  followersCount = null;
  if (!user || !sellerId) return;

  /* Show the seller's follower total to profile visitors, not only the owner. */
  unsubFollowers = onSnapshot(
    query(collection(db, "follows"), where("sellerId", "==", sellerId)),
    snap => { followersCount = snap.size; renderFollow(); },
    error => console.warn("Followers:", error)
  );

  if (user.uid !== sellerId) {
    unsubFollow = onSnapshot(
      query(collection(db, "follows"), where("followerId", "==", user.uid), where("sellerId", "==", sellerId)),
      snap => { isFollowing = !snap.empty; renderFollow(); },
      error => console.warn("Follow state:", error)
    );

    const session = getSession();
    if (session.role === "seller") {
      unsubFollowBack = onSnapshot(
        query(collection(db, "follows"), where("followerId", "==", sellerId), where("sellerId", "==", user.uid)),
        snap => { isFollowBack = !snap.empty; renderFollow(); },
        error => console.warn("Follow-back state:", error)
      );
    }
  }
}

async function toggleFollow() {
  const user = getSession().user;
  const session = getSession();
  const targetIsSeller = !!profile && (profile.role === "seller" || profile.accountType === "seller");
  if (!user || user.uid === sellerId || followBusy || !targetIsSeller || !["buyer", "seller"].includes(session.role)) return;
  followBusy = true;
  renderFollow();
  try {
    const ref = doc(db, "follows", `${user.uid}_${sellerId}`);
    if (isFollowing) {
      await deleteDoc(ref);
      isFollowing = false;
    } else {
      await setDoc(ref, { followerId: user.uid, sellerId: sellerId, createdAt: serverTimestamp() });
      isFollowing = true;
    }
    renderFollow();
  } catch (error) {
    console.error("Follow error:", error);
    const n = document.getElementById("notice");
    if (n) { n.textContent = tr("followFailed"); n.classList.add("show"); setTimeout(() => n.classList.remove("show"), 2800); }
  } finally {
    followBusy = false;
    renderFollow();
  }
}


async function openOrCreateChat() {
  const session = getSession();
  const user = session.user;
  if (!user || !["buyer", "seller"].includes(session.role) || user.uid === sellerId || !isFollowing) return;
  const button = $("messageBtn");
  if (button) { button.disabled = true; button.textContent = tr("opening"); }
  try {
    const followRef = doc(db, "follows", `${user.uid}_${sellerId}`);
    const followSnap = await getDoc(followRef);
    if (!followSnap.exists()) throw new Error("Follow the seller before messaging.");
    const chatId = `${user.uid}_${sellerId}`;
    const chatRef = doc(db, "chats", chatId);
    const chatSnap = await getDoc(chatRef);
    if (!chatSnap.exists()) {
      const buyerName = user.displayName || session.data?.fullName || "Buyer";
      const sellerName = currentName() || "Seller";
      await setDoc(chatRef, {
        buyerId: user.uid,
        sellerId,
        participantIds: [user.uid, sellerId],
        participantNames: { [user.uid]: buyerName, [sellerId]: sellerName },
        participantPhotos: {
          [user.uid]: user.photoURL || session.data?.photoURL || session.data?.photoUrl || "",
          [sellerId]: profile?.photoURL || ""
        },
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    }
    location.href = `chat.html?id=${encodeURIComponent(chatId)}`;
  } catch (error) {
    console.error("Open chat:", error);
    const n = $("notice");
    if (n) {
      n.textContent = error.message || "Chat could not be opened.";
      n.classList.add("show");
      setTimeout(() => n.classList.remove("show"), 2800);
    }
  } finally {
    if (button) { button.disabled = false; button.textContent = tr("message"); }
    renderFollow();
  }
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
  $("companyProductsCount").textContent = String(list.length);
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
    /* users/{id} is private; the public copy lives in companies/{id} */
    const snap = await getDoc(doc(db, "companies", sellerId));

    if (snap.exists()) {
      const data = snap.data();

      profile = {
        companyName: data.name || "",
        companyType: data.type || "",
        description: data.description || "",
        photoURL: data.logoURL || data.logo || data.photoURL || "",
        coverPhoto: data.coverPhoto || "",
        role: "seller",
        accountType: "seller",
        createdAt: data.createdAt || null
      };
    }
  } catch (error) {
    /* Company document missing or rules not published yet: use product data */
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

$("followBtn").onclick = toggleFollow;
if ($("messageBtn")) $("messageBtn").onclick = openOrCreateChat;

watchSession(() => {
  updateCartBadge();
  watchFollows();
  watchPublicStats();
  renderAll();
});

if (!sellerId) {
  showNotFound();
} else {
  loadProfile();
  watchPublicStats();

  const q = query(collection(db, "products"), where("sellerId", "==", sellerId));

  onSnapshot(q, snapshot => {
    products = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
    productsLoaded = true;
    productsFailed = false;

    /* Keep a seller page usable when the public companies/{uid} copy is missing.
       Product records already carry the seller's public display name. */
    if (!profile && products.length) {
      const sellerProduct = products.find(p => p.sellerName);
      if (sellerProduct) {
        profile = {
          companyName: sellerProduct.sellerName,
          role: "seller",
          accountType: "seller"
        };
      }
    }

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
