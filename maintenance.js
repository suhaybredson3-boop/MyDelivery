import { auth, db } from "./firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/13.3.0/firebase-auth.js";
import { doc, onSnapshot } from "https://www.gstatic.com/firebasejs/13.3.0/firebase-firestore.js";

const ADMIN_EMAIL = "suhaybredson3@gmail.com";
const LANGUAGE_KEY = "myDeliveryLanguage";
const settingsRef = doc(db, "systemSettings", "global");

const messages = {
  so: {
    title: "Website-ku dayactir ayuu ku jiraa",
    body: "MY DELIVERY hadda waa xiran yahay. Fadlan mar kale isku day.",
    retry: "Dib u hubi",
    unavailableTitle: "Xaaladda website-ka lama xaqiijin",
    unavailable: "Xiriirka adeegga lama helin. Taabo badhanka si aad mar kale u hubiso."
  },
  en: {
    title: "Website under maintenance",
    body: "MY DELIVERY is temporarily unavailable. Please try again shortly.",
    retry: "Check again",
    unavailableTitle: "Website status unavailable",
    unavailable: "We could not verify the website status. Tap the button to try again."
  },
  ar: {
    title: "الموقع تحت الصيانة",
    body: "MY DELIVERY غير متاح مؤقتاً. يرجى المحاولة مرة أخرى قريباً.",
    retry: "إعادة المحاولة",
    unavailableTitle: "تعذر التحقق من حالة الموقع",
    unavailable: "تعذر الاتصال بالخدمة. اضغط لإعادة المحاولة."
  },
  fr: {
    title: "Site en maintenance",
    body: "MY DELIVERY est temporairement indisponible. Veuillez réessayer bientôt.",
    retry: "Réessayer",
    unavailableTitle: "État du site indisponible",
    unavailable: "Impossible de vérifier l’état du site. Appuyez pour réessayer."
  },
  tr: {
    title: "Web sitesi bakımda",
    body: "MY DELIVERY geçici olarak kullanılamıyor. Lütfen biraz sonra tekrar deneyin.",
    retry: "Tekrar kontrol et",
    unavailableTitle: "Web sitesi durumu doğrulanamadı",
    unavailable: "Hizmete bağlanılamadı. Yeniden denemek için düğmeye basın."
  },
  sw: {
    title: "Tovuti inafanyiwa matengenezo",
    body: "MY DELIVERY haipatikani kwa muda. Tafadhali jaribu tena baadaye.",
    retry: "Angalia tena",
    unavailableTitle: "Hali ya tovuti haipatikani",
    unavailable: "Imeshindikana kuthibitisha hali ya tovuti. Bonyeza ujaribu tena."
  }
};

let authReady = false;
let isAdmin = false;
let settingsReady = false;
let websiteEnabled = true;
let maintenanceSettings = {};
let readFailed = false;
let overlay = null;
let unsubscribeSettings = null;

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
  return typeof custom === "string" && custom.trim()
    ? custom.trim()
    : messages[lang].body;
}

function removeOverlay() {
  if (overlay) {
    overlay.remove();
    overlay = null;
  }
  document.body?.style.removeProperty("overflow");
}

function showOverlay(titleText, bodyText) {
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
        #myDeliveryMaintenance button{width:100%;min-height:48px;border:0;border-radius:12px;background:#168b45;color:#fff;font-size:16px;font-weight:700;cursor:pointer}
        #myDeliveryMaintenance button:focus-visible{outline:3px solid #168b4566;outline-offset:3px}
        html[dir="rtl"] #myDeliveryMaintenance{direction:rtl}
        html[data-theme="dark"] #myDeliveryMaintenance{background:#101813;color:#edf7ef}
        html[data-theme="dark"] #myDeliveryMaintenance .md-maint-card{background:#1a2920;border-color:#304337}
        html[data-theme="dark"] #myDeliveryMaintenance p{color:#a4b4a8}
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
    document.body.style.overflow = "hidden";
    overlay.querySelector("#mdMaintenanceRetry").addEventListener("click", () => {
      const button = overlay?.querySelector("#mdMaintenanceRetry");
      if (button) {
        button.disabled = true;
        button.textContent = getLanguage() === "so" ? "Waa la hubinayaa..." : "Checking...";
      }
      startSettingsListener();
    });
  }

  overlay.querySelector("#mdMaintenanceTitle").textContent = titleText;
  overlay.querySelector("#mdMaintenanceMessage").textContent = bodyText;
  const button = overlay.querySelector("#mdMaintenanceRetry");
  button.textContent = text.retry;
  button.disabled = false;
  overlay.dir = lang === "ar" ? "rtl" : "ltr";
}

function renderMaintenanceState() {
  if (!authReady || !document.body) return;
  applyDocumentLanguage();

  if (isAdmin) {
    removeOverlay();
    return;
  }

  // Do not display a maintenance screen until the first Firestore response arrives.
  if (!settingsReady && !readFailed) return;

  const lang = getLanguage();
  if (readFailed) {
    showOverlay(messages[lang].unavailableTitle, messages[lang].unavailable);
  } else if (!websiteEnabled) {
    showOverlay(messages[lang].title, getMaintenanceMessage(maintenanceSettings, lang));
  } else {
    removeOverlay();
  }
}

function startSettingsListener() {
  if (!authReady || isAdmin) return;
  if (unsubscribeSettings) {
    unsubscribeSettings();
    unsubscribeSettings = null;
  }

  readFailed = false;
  renderMaintenanceState();

  unsubscribeSettings = onSnapshot(
    settingsRef,
    snapshot => {
      settingsReady = true;
      readFailed = false;
      maintenanceSettings = snapshot.exists() ? (snapshot.data() || {}) : {};
      websiteEnabled = maintenanceSettings.websiteEnabled !== false;
      renderMaintenanceState();
    },
    error => {
      console.error("MY DELIVERY maintenance status check failed:", error);
      settingsReady = true;
      readFailed = true;
      renderMaintenanceState();
    }
  );
}

// Wait for Firebase authentication before deciding whether to show maintenance.
// This prevents the admin from briefly seeing the maintenance overlay on page load.
onAuthStateChanged(
  auth,
  user => {
    authReady = true;
    isAdmin = Boolean(
      user &&
      user.emailVerified === true &&
      String(user.email || "").toLowerCase() === ADMIN_EMAIL
    );

    if (isAdmin) {
      if (unsubscribeSettings) {
        unsubscribeSettings();
        unsubscribeSettings = null;
      }
      removeOverlay();
      return;
    }

    startSettingsListener();
  },
  error => {
    console.error("MY DELIVERY authentication state check failed:", error);
    authReady = true;
    isAdmin = false;
    readFailed = true;
    settingsReady = true;
    renderMaintenanceState();
  }
);

window.addEventListener("storage", event => {
  if (event.key === LANGUAGE_KEY) renderMaintenanceState();
});

window.addEventListener("myDeliveryLanguageChanged", renderMaintenanceState);
