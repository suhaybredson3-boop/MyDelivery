/* =================================
   MY DELIVERY - SHARED HELPERS
   Used by category pages and company.html
================================= */

import { auth, db } from "./firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/13.3.0/firebase-auth.js";
import {
  doc,
  getDoc,
  setDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.3.0/firebase-firestore.js";

export { auth, db };

export const ADMIN_EMAIL = "suhaybredson3@gmail.com";
export const LANG_KEY = "myDeliveryLanguage";
export const $ = id => document.getElementById(id);

/* ---------- CATEGORIES (same ids as home.html) ---------- */
export const CATEGORIES = [
  { id: "food", file: "food.html", so: "Cunto", en: "Food", ar: "طعام", fr: "Alimentation", tr: "Yiyecek", es: "Comida", icon: "utensils" },
  { id: "grocery", file: "grocery.html", so: "Raashin", en: "Grocery", ar: "بقالة", fr: "Épicerie", tr: "Market", es: "Supermercado", icon: "basket" },
  { id: "electronics", file: "electronics.html", so: "Elektaroonig", en: "Electronics", ar: "إلكترونيات", fr: "Électronique", tr: "Elektronik", es: "Electrónica", icon: "monitor" },
  { id: "clothing", file: "clothing.html", so: "Dharka", en: "Clothing", ar: "ملابس", fr: "Vêtements", tr: "Giyim", es: "Ropa", icon: "shirt" },
  { id: "cosmetics", file: "cosmetics.html", so: "Isqurxin", en: "Cosmetics", ar: "مستحضرات التجميل", fr: "Cosmétiques", tr: "Kozmetik", es: "Cosmética", icon: "sparkles" },
  { id: "furniture", file: "furniture.html", so: "Alaabta guriga", en: "Furniture", ar: "أثاث", fr: "Meubles", tr: "Mobilya", es: "Muebles", icon: "chair" },
  { id: "construction", file: "construction.html", so: "Dhismaha", en: "Construction", ar: "البناء", fr: "Construction", tr: "İnşaat", es: "Construcción", icon: "building" },
  { id: "automotive", file: "automotive.html", so: "Gaadiid", en: "Automotive", ar: "السيارات", fr: "Automobile", tr: "Otomotiv", es: "Automoción", icon: "car" },
  { id: "books", file: "books.html", so: "Buugaag", en: "Books", ar: "كتب", fr: "Livres", tr: "Kitaplar", es: "Libros", icon: "book" },
  { id: "agriculture", file: "agriculture.html", so: "Beeraha", en: "Agriculture", ar: "الزراعة", fr: "Agriculture", tr: "Tarım", es: "Agricultura", icon: "sprout" },
  { id: "household", file: "household.html", so: "Qalabka guriga", en: "Household", ar: "مستلزمات المنزل", fr: "Articles ménagers", tr: "Ev Ürünleri", es: "Hogar", icon: "house" },
  { id: "furniture_service", file: "services.html", so: "Adeegyo", en: "Services", ar: "خدمات", fr: "Services", tr: "Hizmetler", es: "Servicios", icon: "briefcase" },
  { id: "stationery", file: "stationery.html", so: "Qalabka xafiiska", en: "Stationery", ar: "قرطاسية", fr: "Papeterie", tr: "Kırtasiye", es: "Papelería", icon: "pencil" },
  { id: "other", file: "other.html", so: "Kale", en: "Other items", ar: "أخرى", fr: "Autres", tr: "Diğer", es: "Otros", icon: "package" }
];

export const ICONS = {
  utensils: '<path d="M4 3v7a3 3 0 0 0 6 0V3M7 3v18M17 3v18M17 3c-3 3-3 8 0 10"/>',
  basket: '<path d="m3 10 2 11h14l2-11zM8 10l4-7 4 7M9 14v4M15 14v4"/>',
  monitor: '<rect x="3" y="3" width="18" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>',
  shirt: '<path d="m8 4-5 3 3 5 3-2v10h6V10l3 2 3-5-5-3a5 5 0 0 1-8 0z"/>',
  sparkles: '<path d="m12 3 1.5 6L20 11l-6.5 2L12 20l-1.5-7L4 11l6.5-2z"/>',
  chair: '<path d="M5 11V7a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v4M5 11a3 3 0 0 0-3 3v4h20v-4a3 3 0 0 0-3-3zM5 18v3M19 18v3"/>',
  building: '<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M8 7h2M14 7h2M8 11h2M14 11h2M10 21v-5h4v5"/>',
  cross: '<path d="M10 3h4v7h7v4h-7v7h-4v-7H3v-4h7z"/>',
  car: '<path d="m5 11 2-6h10l2 6M3 11h18l1 8H2zM6 15h.01M18 15h.01M6 19v2M18 19v2"/>',
  book: '<path d="M4 4h7a3 3 0 0 1 3 3v14a3 3 0 0 0-3-3H4zM20 4h-3a3 3 0 0 0-3 3v14a3 3 0 0 1 3-3h3z"/>',
  sprout: '<path d="M12 21v-9M12 12C4 12 3 6 3 4c6 0 9 3 9 8M12 15c0-6 4-9 9-9 0 5-3 9-9 9"/>',
  house: '<path d="m3 11 9-8 9 8v10h-6v-6H9v6H3z"/>',
  briefcase: '<rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V4h8v3M3 12h18M10 12v2h4v-2"/>',
  pencil: '<path d="m4 16-1 5 5-1L20 8l-4-4zM14 6l4 4"/>',
  package: '<path d="m12 3 9 5-9 5-9-5zM3 8v9l9 5 9-5V8M12 13v9"/>',
  store: '<path d="M4 9 5.5 4h13L20 9M4 9a2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 5 0M5 12v8h14v-8M10 20v-5h4v5"/>',
  home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>'
};

export function svgIcon(name) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ICONS.package}</svg>`;
}

/* ---------- TRANSLATIONS (SO / EN / AR) ---------- */
const T = {
  so: {
    home: "Home", back: "Dib u noqo",
    seeMore: "Eeg wax badan", loadMore: "Soo bandhig wax dheeraad ah",
    products: "Alaabaha", companies: "Shirkadaha",
    noProducts: "Alaab lama helin.", noCompanies: "Shirkad lama helin.",
    searchCategory: "Raadi qaybtan...", searchCompany: "Raadi alaabta shirkadda...",
    order: "Cart +", yourProduct: "Alaabtaada",
    added: "Alaabta waxaa lagu daray gaadhiga.",
    login: "Fadlan marka hore gal.",
    ownProduct: "Ma dalban kartid alaabtaada.",
    noOrderRole: "Koontadan wax dalab ah lagama samayn karo.",
    failed: "Khalad ayaa dhacay.",
    favorite: "Waxaa lagu daray Favorites.",
    favFail: "Favorites lama kaydin. Hubi Firestore Rules.",
    loadingError: "Xogta lama soo rari karin. Hubi Firestore Rules.",
    company: "Shirkad", visitCompany: "Fur shirkadda",
    editProfile: "Maamul profile-kaaga",
    companyNotFound: "Shirkaddan lama helin.",
    unavailable: "Shirkaddan hadda lama heli karo.",
    productsCount: "alaab", memberSince: "Xubin laga bilaabo",
    followBack: "Dib u raac", message: "Farriin", opening: "Waa la furayaa...",
    follow: "Raac", following: "Jooji raacista", unfollow: "Jooji raacista", followFirst: "Raac si aad fariin u dirto", followers: "Raacayaasha", followFailed: "Raacista lama dhamaystirin. Isku day mar kale.",
    about: "Ku saabsan", noDescription: "Faahfaahin lama darin weli.",
    allCategories: "Dhammaan qaybaha", language: "Luqadda", theme: "Mawduuca",
    cart: "Cart", categoryNotFound: "Qaybtan lama helin.",
    sellerOwn: "Tani waa shirkaddaada."
  },
  en: {
    home: "Home", back: "Back",
    seeMore: "See More", loadMore: "Load more",
    products: "Products", companies: "Companies",
    noProducts: "No products found.", noCompanies: "No companies found.",
    searchCategory: "Search this category...", searchCompany: "Search this company's products...",
    order: "Cart +", yourProduct: "Your product",
    added: "Product added to cart.",
    login: "Please login first.",
    ownProduct: "You cannot order your own product.",
    noOrderRole: "This account cannot place orders.",
    failed: "Something went wrong.",
    favorite: "Added to Favorites.",
    favFail: "Could not save Favorites. Check Firestore Rules.",
    loadingError: "Data could not load. Check Firestore Rules.",
    company: "Company", visitCompany: "Visit company",
    editProfile: "Manage your profile",
    companyNotFound: "This company was not found.",
    unavailable: "This company is currently unavailable.",
    productsCount: "products", memberSince: "Member since",
    followBack: "Follow Back", message: "Message", opening: "Opening...",
    follow: "Follow", following: "Unfollow", unfollow: "Unfollow", followFirst: "Follow to send a message", followers: "Followers", followFailed: "Could not update follow. Please try again.",
    about: "About", noDescription: "No description added yet.",
    allCategories: "All categories", language: "Language", theme: "Theme",
    cart: "Cart", categoryNotFound: "This category was not found.",
    sellerOwn: "This is your company."
  },
  fr: {
    home: "Accueil", back: "Retour",
    seeMore: "Voir plus", loadMore: "Charger plus",
    products: "Produits", companies: "Entreprises",
    noProducts: "Aucun produit trouvé.", noCompanies: "Aucune entreprise trouvée.",
    searchCategory: "Rechercher dans cette catégorie...", searchCompany: "Rechercher dans les produits de cette entreprise...",
    order: "Panier +", yourProduct: "Votre produit",
    added: "Produit ajouté au panier.",
    login: "Veuillez d'abord vous connecter.",
    ownProduct: "Vous ne pouvez pas commander votre propre produit.",
    noOrderRole: "Ce compte ne peut pas passer de commandes.",
    failed: "Une erreur s'est produite.",
    favorite: "Ajouté aux favoris.",
    favFail: "Impossible d'enregistrer les favoris. Vérifiez les règles Firestore.",
    loadingError: "Impossible de charger les données. Vérifiez les règles Firestore.",
    company: "Entreprise", visitCompany: "Voir l'entreprise",
    editProfile: "Gérer votre profil",
    companyNotFound: "Cette entreprise est introuvable.",
    unavailable: "Cette entreprise est actuellement indisponible.",
    productsCount: "produits", memberSince: "Membre depuis",
    follow: "Suivre", following: "Ne plus suivre", unfollow: "Ne plus suivre", followFirst: "Suivez pour envoyer un message", followers: "Abonnés", followFailed: "Impossible de mettre à jour. Réessayez.",
    about: "À propos", noDescription: "Aucune description ajoutée pour le moment.",
    allCategories: "Toutes les catégories", language: "Langue", theme: "Thème",
    cart: "Panier", categoryNotFound: "Cette catégorie est introuvable.",
    sellerOwn: "Ceci est votre entreprise."
  },
  tr: {
    home: "Ana Sayfa", back: "Geri",
    seeMore: "Daha Fazla Gör", loadMore: "Daha fazla yükle",
    products: "Ürünler", companies: "Şirketler",
    noProducts: "Ürün bulunamadı.", noCompanies: "Şirket bulunamadı.",
    searchCategory: "Bu kategoride ara...", searchCompany: "Bu şirketin ürünlerinde ara...",
    order: "Sepet +", yourProduct: "Ürününüz",
    added: "Ürün sepete eklendi.",
    login: "Lütfen önce giriş yapın.",
    ownProduct: "Kendi ürününüzü sipariş edemezsiniz.",
    noOrderRole: "Bu hesap sipariş veremez.",
    failed: "Bir şeyler ters gitti.",
    favorite: "Favorilere eklendi.",
    favFail: "Favoriler kaydedilemedi. Firestore Kurallarını kontrol edin.",
    loadingError: "Veriler yüklenemedi. Firestore Kurallarını kontrol edin.",
    company: "Şirket", visitCompany: "Şirketi ziyaret et",
    editProfile: "Profilinizi yönetin",
    companyNotFound: "Bu şirket bulunamadı.",
    unavailable: "Bu şirket şu anda kullanılamıyor.",
    productsCount: "ürün", memberSince: "Üyelik başlangıcı",
    followBack: "Sen de takip et", message: "Mesaj", opening: "Açılıyor...",
    follow: "Takip Et", following: "Takibi bırak", unfollow: "Takibi bırak", followFirst: "Mesaj göndermek için takip edin", followers: "Takipçiler", followFailed: "Takip güncellenemedi. Tekrar deneyin.",
    about: "Hakkında", noDescription: "Henüz açıklama eklenmedi.",
    allCategories: "Tüm kategoriler", language: "Dil", theme: "Tema",
    cart: "Sepet", categoryNotFound: "Bu kategori bulunamadı.",
    sellerOwn: "Bu sizin şirketiniz."
  },
  es: {
    home: "Inicio", back: "Atrás",
    seeMore: "Ver más", loadMore: "Cargar más",
    products: "Productos", companies: "Empresas",
    noProducts: "No se encontraron productos.", noCompanies: "No se encontraron empresas.",
    searchCategory: "Buscar en esta categoría...", searchCompany: "Buscar en los productos de esta empresa...",
    order: "Carrito +", yourProduct: "Tu producto",
    added: "Producto añadido al carrito.",
    login: "Inicia sesión primero.",
    ownProduct: "No puedes pedir tu propio producto.",
    noOrderRole: "Esta cuenta no puede hacer pedidos.",
    failed: "Algo salió mal.",
    favorite: "Añadido a favoritos.",
    favFail: "No se pudieron guardar los favoritos. Revisa las reglas de Firestore.",
    loadingError: "No se pudieron cargar los datos. Revisa las reglas de Firestore.",
    company: "Empresa", visitCompany: "Visitar empresa",
    editProfile: "Gestiona tu perfil",
    companyNotFound: "No se encontró esta empresa.",
    unavailable: "Esta empresa no está disponible actualmente.",
    productsCount: "productos", memberSince: "Miembro desde",
    follow: "Seguir", following: "Dejar de seguir", unfollow: "Dejar de seguir", followFirst: "Sigue para enviar un mensaje", followers: "Seguidores", followFailed: "No se pudo actualizar. Inténtalo de nuevo.",
    about: "Acerca de", noDescription: "Aún no se ha añadido ninguna descripción.",
    allCategories: "Todas las categorías", language: "Idioma", theme: "Tema",
    cart: "Carrito", categoryNotFound: "No se encontró esta categoría.",
    sellerOwn: "Esta es tu empresa."
  },
  ar: {
    home: "الرئيسية", back: "رجوع",
    seeMore: "عرض المزيد", loadMore: "تحميل المزيد",
    products: "المنتجات", companies: "الشركات",
    noProducts: "لا توجد منتجات.", noCompanies: "لا توجد شركات.",
    searchCategory: "ابحث في هذا القسم...", searchCompany: "ابحث في منتجات الشركة...",
    order: "السلة +", yourProduct: "منتجك",
    added: "تمت إضافة المنتج إلى السلة.",
    login: "يرجى تسجيل الدخول أولاً.",
    ownProduct: "لا يمكنك طلب منتجك الخاص.",
    noOrderRole: "لا يمكن إجراء طلبات من هذا الحساب.",
    failed: "حدث خطأ.",
    favorite: "تمت الإضافة إلى المفضلة.",
    favFail: "تعذر حفظ المفضلة. تحقق من قواعد Firestore.",
    loadingError: "تعذر تحميل البيانات. تحقق من قواعد Firestore.",
    company: "شركة", visitCompany: "زيارة الشركة",
    editProfile: "إدارة ملفك الشخصي",
    companyNotFound: "لم يتم العثور على هذه الشركة.",
    unavailable: "هذه الشركة غير متاحة حالياً.",
    productsCount: "منتج", memberSince: "عضو منذ",
    followBack: "رد المتابعة", message: "مراسلة", opening: "جارٍ الفتح...",
    follow: "متابعة", following: "إلغاء المتابعة", unfollow: "إلغاء المتابعة", followFirst: "تابع لإرسال رسالة", followers: "المتابعون", followFailed: "تعذر تحديث المتابعة. حاول مرة أخرى.",
    about: "نبذة", noDescription: "لم تتم إضافة وصف بعد.",
    allCategories: "كل الأقسام", language: "اللغة", theme: "المظهر",
    cart: "السلة", categoryNotFound: "لم يتم العثور على هذا القسم.",
    sellerOwn: "هذه شركتك."
  }
};

export function language() {
  try {
    const l = localStorage.getItem(LANG_KEY) || "so";
    return ["so", "en", "ar", "tr"].includes(l) ? l : "so";
  } catch (e) {
    return "so";
  }
}

export function tr(key) {
  return (T[language()] && T[language()][key]) || T.so[key] || key;
}

export function categoryName(cat) {
  return cat[language()] || cat.so;
}

export function applyLanguage() {
  const lang = language();
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";

  document.querySelectorAll("[data-t]").forEach(el => {
    const value = T[lang][el.dataset.t];
    if (value) el.textContent = value;
  });

  document.querySelectorAll("[data-ph]").forEach(el => {
    const value = T[lang][el.dataset.ph];
    if (value) el.placeholder = value;
  });
}

/* Wires the language select + theme button in the top bar */
export function initChrome(onLanguageChange) {
  const select = $("langSel");

  if (select) {
    select.value = language();
    select.onchange = () => {
      try { localStorage.setItem(LANG_KEY, select.value); } catch (e) {}
      applyLanguage();
      if (onLanguageChange) onLanguageChange();
    };
  }

  const themeButton = $("themeBtn");

  if (themeButton) {
    themeButton.onclick = () => {
      const theme = window.MyDeliveryTheme;
      if (!theme) return;
      theme.setTheme(theme.getActiveTheme() === "dark" ? "light" : "dark");
    };
  }

  window.addEventListener("storage", e => {
    if (e.key === LANG_KEY) {
      if (select) select.value = language();
      applyLanguage();
      if (onLanguageChange) onLanguageChange();
    }
  });

  applyLanguage();
}

/* ---------- SMALL HELPERS ---------- */
export function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}

export function safeImage(url) {
  const value = String(url || "").trim();
  return value.startsWith("data:image/") ||
    value.startsWith("https://") ||
    value.startsWith("http://") ? value : "";
}

export function formatPrice(value, currency = "USD") {
  if (value === null || value === undefined || value === "") return "";
  const number = Number(value);
  if (!Number.isFinite(number)) return String(value);
  const amount = number.toLocaleString("en-US", { maximumFractionDigits: 2 });
  const code = String(currency || "USD").toUpperCase();
  return code === "USD" ? "$" + amount : code + " " + amount;
}

export function normalizeCategory(value = "") {
  const s = String(value).toLowerCase().trim();
  const map = {
    "clothes & fashion": "clothing",
    "clothing & fashion": "clothing",
    "food & drinks": "food",
    "services": "furniture_service"
  };
  return map[s] || s;
}

/* Every product belongs to exactly one category page */
export function categoryOf(product) {
  const key = normalizeCategory(product.category || "");
  return CATEGORIES.some(c => c.id === key) ? key : "other";
}

/* Company name shown for a seller's users/{id} document */
export function companyNameOfUser(u = {}) {
  return u.companyName || u.businessName || u.company || u.name || u.fullName || "";
}

export function companyLink(sellerId) {
  return `company.html?id=${encodeURIComponent(sellerId)}`;
}

let noticeTimer = null;
export function showNotice(message) {
  const n = $("notice");
  if (!n) return;
  n.textContent = message;
  n.classList.add("show");
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => n.classList.remove("show"), 2800);
}

/* ---------- SESSION (same role rules as home.html) ---------- */
let session = { user: null, role: "guest", data: null };

export function getSession() {
  return session;
}

export function watchSession(callback) {
  onAuthStateChanged(auth, async user => {
    if (!user) {
      session = { user: null, role: "guest", data: null };
      callback(session);
      return;
    }

    let data = {};

    try {
      const snap = await getDoc(doc(db, "users", user.uid));
      data = snap.exists() ? snap.data() : {};
    } catch (error) {
      console.warn("User profile:", error);
    }

    const isAdmin =
      user.emailVerified === true &&
      user.email?.toLowerCase() === ADMIN_EMAIL;

    let role = isAdmin ? "admin" : (data.role || data.accountType || "buyer");
    if (!["admin", "seller", "buyer"].includes(role)) role = "buyer";

    session = { user, role, data };
    callback(session);
    syncOwnCompany();
  });
}

/* ---------- PUBLIC COMPANY PROFILE (companies/{uid}) ---------- */
/* users/{uid} is private (Firestore Rules), so each approved seller keeps a
   public copy of ONLY the public fields in companies/{uid}. */
function hashString(text) {
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) | 0;
  return String(h);
}

export async function syncOwnCompany() {
  const { user, role, data } = session;

  if (!user || role !== "seller" || !data) return;
  if (data.blocked === true) return;
  if (!(data.approved === true || data.approvalStatus === "approved")) return;

  const name = companyNameOfUser(data);
  if (!name) return;

  const payload = {
    name,
    type: data.companyType || data.businessCategory || data.businessType || data.business || "",
    description: data.description || data.bio || "",
    photoURL: data.photoURL || data.photo || "",
    coverPhoto: data.coverPhoto || "",
    ownerId: user.uid
  };

  const key = `myDeliveryCompanySync_${user.uid}`;
  const signature = hashString(JSON.stringify(payload));

  try {
    if (localStorage.getItem(key) === signature) return;
  } catch (e) {}

  try {
    const full = { ...payload, updatedAt: serverTimestamp() };
    if (data.createdAt) full.createdAt = data.createdAt;

    await setDoc(doc(db, "companies", user.uid), full, { merge: true });

    try { localStorage.setItem(key, signature); } catch (e) {}
  } catch (error) {
    console.warn("Company sync:", error);
  }
}

/* ---------- CART (same storage format as home.html) ---------- */
function cartKey() {
  return session.user ? `myDeliveryCart_${session.user.uid}` : "";
}

export function readCart() {
  if (!session.user) return [];
  try {
    const value = JSON.parse(localStorage.getItem(cartKey()) || "[]");
    return Array.isArray(value) ? value : [];
  } catch (e) {
    return [];
  }
}

export function updateCartBadge() {
  const badge = $("topCartBadge");
  if (!badge) return;
  const count = readCart().reduce((sum, item) => sum + (Number(item.quantity) || 1), 0);
  badge.textContent = count > 99 ? "99+" : String(count);
  badge.classList.toggle("hidden", count === 0);
}

export function addToCart(p) {
  if (!session.user) { showNotice(tr("login")); return; }

  const sellerId = p.sellerId || p.userId || "";

  if (sellerId === session.user.uid) {
    showNotice(tr("ownProduct"));
    return;
  }

  if (!["buyer", "seller", "admin"].includes(session.role)) {
    showNotice(tr("noOrderRole"));
    return;
  }

  try {
    if (!p.id) throw new Error("Product ID missing");

    const cart = readCart();
    const found = cart.find(x => x.id === p.id);

    if (found) {
      found.quantity = (Number(found.quantity) || 1) + 1;
    } else {
      cart.push({
        id: p.id,
        name: p.name || p.title || "Product",
        price: Number(p.price) || 0,
        image: p.image || p.imageUrl || "",
        sellerId,
        quantity: 1
      });
    }

    localStorage.setItem(cartKey(), JSON.stringify(cart));
    updateCartBadge();
    showNotice(tr("added"));
  } catch (error) {
    console.error("Cart error:", error);
    showNotice(tr("failed"));
  }
}

async function addFavorite(p) {
  if (!session.user) { showNotice(tr("login")); return; }
  if (!["buyer", "seller", "admin"].includes(session.role)) return;

  try {
    await setDoc(doc(db, "favorites", session.user.uid + "_" + p.id), {
      userId: session.user.uid,
      productId: p.id,
      createdAt: serverTimestamp()
    });
    showNotice(tr("favorite"));
  } catch (error) {
    console.error("Favorite error:", error);
    showNotice(tr("favFail"));
  }
}

/* ---------- PRODUCT CARD (same look as home.html + clickable company) ---------- */
export function renderProductCard(p, options = {}) {
  const sellerId = p.sellerId || p.userId || "";
  const image = safeImage(p.image || p.imageUrl);
  const name = p.name || p.title || "Product";
  const companyName = p.sellerName || "";
  const isOwn = !!session.user && sellerId === session.user.uid;

  let companyHTML = "";

  if (companyName && sellerId && options.linkCompany !== false) {
    companyHTML = `<a class="sellerLink" href="${companyLink(sellerId)}">${svgIcon("store")}<span>${escapeHTML(companyName)}</span></a>`;
  } else if (companyName) {
    companyHTML = `<span class="sellerLink plain">${svgIcon("store")}<span>${escapeHTML(companyName)}</span></span>`;
  }

  const card = document.createElement("article");
  card.className = "productCard";

  card.innerHTML = `
    <div class="productImage">
      ${image
        ? `<img src="${escapeHTML(image)}" alt="${escapeHTML(name)}" loading="lazy">`
        : `<span class="imagePlaceholder">MY DELIVERY</span>`}
      <button class="favBtn" type="button" aria-label="Favorite">
        <svg viewBox="0 0 24 24"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8z"/></svg>
      </button>
    </div>
    <div class="productInfo">
      <div class="productName">${escapeHTML(name)}</div>
      <div class="productPrice">${escapeHTML(formatPrice(p.price, p.currency))}</div>
      ${companyHTML}
      <div class="cardActions">
        <button class="cartBtn" type="button">${escapeHTML(tr("order"))}</button>
      </div>
    </div>`;

  const cartButton = card.querySelector(".cartBtn");
  cartButton.onclick = () => addToCart(p);
  card.querySelector(".favBtn").onclick = () => addFavorite(p);

  if (isOwn) {
    cartButton.disabled = true;
    cartButton.textContent = tr("yourProduct");
    cartButton.style.opacity = ".55";
  }

  return card;
}

/* Top bar category chips (links to category pages) */
export function renderCategoryNav(holder, activeId) {
  holder.innerHTML = "";

  const homeLink = document.createElement("a");
  homeLink.className = "catBtn";
  homeLink.href = "home.html";
  homeLink.innerHTML = svgIcon("home") + `<span>${escapeHTML(tr("home"))}</span>`;
  holder.appendChild(homeLink);

  CATEGORIES.forEach(cat => {
    const link = document.createElement("a");
    link.className = "catBtn" + (cat.id === activeId ? " active" : "");
    link.href = cat.file;
    link.innerHTML = svgIcon(cat.icon) + `<span>${escapeHTML(categoryName(cat))}</span>`;
    holder.appendChild(link);
  });
}
