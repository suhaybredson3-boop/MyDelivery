import { auth, db } from "./firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/13.3.0/firebase-auth.js";
import { doc, onSnapshot } from "https://www.gstatic.com/firebasejs/13.3.0/firebase-firestore.js";

const ADMIN_EMAIL = "suhaybredson3@gmail.com";
const settingsRef = doc(db, "systemSettings", "global");
const LANGUAGE_KEY = "myDeliveryLanguage";
const messages = {
  so: { title: "Website-ku dayactir ayuu ku jiraa", body: "MY DELIVERY hadda waa xiran yahay. Fadlan mar kale isku day.", retry: "Dib u hubi", unavailable: "Lama xaqiijin karo xaaladda website-ka. Fadlan dib u hubi." },
  en: { title: "Website under maintenance", body: "MY DELIVERY is temporarily unavailable. Please try again shortly.", retry: "Check again", unavailable: "We cannot verify the website status right now. Please try again." },
  ar: { title: "الموقع تحت الصيانة", body: "MY DELIVERY غير متاح مؤقتاً. يرجى المحاولة مرة أخرى قريباً.", retry: "إعادة المحاولة", unavailable: "لا يمكن التحقق من حالة الموقع الآن. يرجى المحاولة مرة أخرى." },
  fr: { title: "Site en maintenance", body: "MY DELIVERY est temporairement indisponible. Veuillez réessayer bientôt.", retry: "Réessayer", unavailable: "Impossible de vérifier l’état du site. Veuillez réessayer." },
  tr: { title: "Web sitesi bakımda", body: "MY DELIVERY geçici olarak kullanılamıyor. Lütfen biraz sonra tekrar deneyin.", retry: "Tekrar kontrol et", unavailable: "Web sitesinin durumu şu anda doğrulanamıyor. Lütfen tekrar deneyin." },
  sw: { title: "Tovuti inafanyiwa matengenezo", body: "MY DELIVERY haipatikani kwa muda. Tafadhali jaribu tena baadaye.", retry: "Angalia tena", unavailable: "Hali ya tovuti haiwezi kuthibitishwa sasa. Tafadhali jaribu tena." }
};

let isAdmin = false;
let currentSettings = null;
let readFailed = false;
let overlay = null;

function getLanguage() {
  try {
    const code = localStorage.getItem(LANGUAGE_KEY) || "so";
    return messages[code] ? code : "so";
  } catch {
    return "so";
  }
}

function applyDocumentLanguage() {
  const lang = getLanguage();
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
}

function getMaintenanceMessage(settings, lang) {
  const custom = settings?.maintenanceMessage || settings?.websiteMessage || settings?.offMessage;
  if (custom && typeof custom === "object") {
    return String(custom[lang] || custom.en || custom.so || messages[lang].body);
  }
  return typeof custom === "string" && custom.trim() ? custom.trim() : messages[lang].body;
}

function removeOverlay() {
  if (overlay) {
    overlay.remove();
    overlay = null;
  }
}

function showOverlay(bodyText, titleText) {
  if (isAdmin || !document.body) return;
  const lang = getLanguage();
  const text = messages[lang];
  if (!overlay) {
    overlay = document.createElement("section");
    overlay.id = "myDeliveryMaintenance";
    overlay.setAttribute("role", "alertdialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.innerHTML = `
      <style>
        #myDeliveryMaintenance{position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;padding:20px;background:#f3faf5;color:#17251c;font-family:Arial,Helvetica,sans-serif}
        #myDeliveryMaintenance .md-maint-card{width:100%;max-width:410px;padding:30px 24px;text-align:center;background:#fff;border:1px solid #e3eee6;border-radius:22px;box-shadow:0 12px 40px rgba(15,70,35,.12)}
        #myDeliveryMaintenance .md-maint-icon{width:72px;height:72px;margin:0 auto 18px;display:grid;place-items:center;border-radius:50%;background:#e8f5ec;color:#168b45}
        #myDeliveryMaintenance h1{margin:0 0 12px;color:#168b45;font-size:23px;line-height:1.3}
        #myDeliveryMaintenance p{margin:0 0 22px;color:#526258;font-size:15px;line-height:1.7;overflow-wrap:anywhere}
        #myDeliveryMaintenance button{width:100%;min-height:48px;border:0;border-radius:12px;background:#168b45;color:#fff;font-size:16px;font-weight:700;cursor:pointer;transition:transform .16s,background .16s}
        #myDeliveryMaintenance button:hover{background:#116b37}
        #myDeliveryMaintenance button:active{transform:scale(.98)}
        #myDeliveryMaintenance button:focus-visible{outline:3px solid #168b4566;outline-offset:3px}
        html[dir="rtl"] #myDeliveryMaintenance{direction:rtl}
        @media(prefers-reduced-motion:reduce){#myDeliveryMaintenance button{transition:none}}
        @media(prefers-color-scheme:dark){html[data-theme="dark"] #myDeliveryMaintenance{background:#101813;color:#edf7ef}html[data-theme="dark"] #myDeliveryMaintenance .md-maint-card{background:#1a2920;border-color:#304337}html[data-theme="dark"] #myDeliveryMaintenance p{color:#a4b4a8}}
      </style>
      <div class="md-maint-card">
        <div class="md-maint-icon" aria-hidden="true">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 3v9"/><path d="M7.5 5.8a8 8 0 1 0 9 0"/>
          </svg>
        </div>
        <h1 id="mdMaintenanceTitle"></h1>
        <p id="mdMaintenanceMessage"></p>
        <button id="mdMaintenanceRetry" type="button"></button>
      </div>`;
    document.body.appendChild(overlay);
    overlay.querySelector("#mdMaintenanceRetry").addEventListener("click", () => location.reload());
  }
  overlay.querySelector("#mdMaintenanceTitle").textContent = titleText || text.title;
  overlay.querySelector("#mdMaintenanceMessage").textContent = bodyText;
  overlay.querySelector("#mdMaintenanceRetry").textContent = text.retry;
  overlay.dir = lang === "ar" ? "rtl" : "ltr";
}

function updateMaintenanceView() {
  applyDocumentLanguage();
  if (isAdmin) {
    removeOverlay();
    return;
  }
  if (readFailed) {
    const lang = getLanguage();
    showOverlay(messages[lang].unavailable, messages[lang].title);
    return;
  }
  if (currentSettings && currentSettings.websiteEnabled === false) {
    const lang = getLanguage();
    showOverlay(getMaintenanceMessage(currentSettings, lang), messages[lang].title);
    return;
  }
  removeOverlay();
}

onAuthStateChanged(auth, user => {
  isAdmin = Boolean(
    user &&
    user.emailVerified === true &&
    String(user.email || "").toLowerCase() === ADMIN_EMAIL
  );
  updateMaintenanceView();
});

onSnapshot(settingsRef, snapshot => {
  currentSettings = snapshot.exists() ? (snapshot.data() || {}) : { websiteEnabled: true };
  readFailed = false;
  updateMaintenanceView();
}, error => {
  console.error("MY DELIVERY maintenance status check failed:", error);
  readFailed = true;
  updateMaintenanceView();
});

window.addEventListener("storage", event => {
  if (event.key === LANGUAGE_KEY) updateMaintenanceView();
});
