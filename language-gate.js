/* =================================
   MY DELIVERY - FIRST VISIT LANGUAGE PICKER
   - Shown to visitors who are not signed in and have not chosen a language yet
   - After a choice it is never shown again (change it later in Settings)
   - Logout clears the saved language, so it is shown again after logout
================================= */

import { auth } from "./firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/13.3.0/firebase-auth.js";

const LANGUAGE_KEY = "myDeliveryLanguage";

const LANGUAGES = [
  { code: "so", label: "Soomaali", dir: "ltr" },
  { code: "en", label: "English", dir: "ltr" },
  { code: "ar", label: "العربية", dir: "rtl" },
  { code: "fr", label: "Français", dir: "ltr" },
  { code: "tr", label: "Türkçe", dir: "ltr" },
  { code: "es", label: "Español", dir: "ltr" }
];

function savedLanguage() {
  try {
    return localStorage.getItem(LANGUAGE_KEY);
  } catch (e) {
    return "";
  }
}

function showPicker() {
  if (document.getElementById("languageGate")) return;

  const overlay = document.createElement("div");
  overlay.id = "languageGate";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-label", "Choose your language");

  overlay.innerHTML = `
    <style>
      #languageGate{
        position:fixed;inset:0;z-index:999998;display:flex;align-items:center;
        justify-content:center;padding:20px;background:#f3faf5;
        font-family:Arial,sans-serif;animation:lgFade .25s ease
      }
      html[data-theme="dark"] #languageGate{background:#101713}
      #languageGate .lgCard{
        width:100%;max-width:380px;padding:30px 22px;text-align:center;
        background:#fff;border-radius:20px;box-shadow:0 8px 35px rgba(0,0,0,.10)
      }
      html[data-theme="dark"] #languageGate .lgCard{background:#19231d;color:#edf5ef}
      #languageGate img{
        width:76px;height:76px;object-fit:cover;border-radius:18px;margin-bottom:14px
      }
      #languageGate h2{margin:0 0 6px;color:#168b45;font-size:22px}
      #languageGate p{margin:0 0 22px;color:#78867d;font-size:14px;line-height:1.6}
      #languageGate button{
        display:block;width:100%;margin-top:10px;padding:15px;border:0;
        border-radius:12px;background:#168b45;color:#fff;font-size:17px;
        font-weight:bold;cursor:pointer;transition:transform .15s,background .15s
      }
      #languageGate button:hover{background:#116b37}
      #languageGate button:active{transform:scale(.97)}
      #languageGate button:focus-visible{outline:3px solid #168b4555;outline-offset:2px}
      @keyframes lgFade{from{opacity:0}to{opacity:1}}
      @media(prefers-reduced-motion:reduce){
        #languageGate,#languageGate button{animation:none;transition:none}
      }
    </style>
    <div class="lgCard">
      <img src="logo.png" alt="MY DELIVERY">
      <h2>MY DELIVERY</h2>
      <p>Dooro luqadda &middot; Choose your language &middot; اختر لغتك<br>Choisissez votre langue &middot; Dilinizi seçin &middot; Elige tu idioma</p>
    </div>
  `;

  const card = overlay.querySelector(".lgCard");

  LANGUAGES.forEach(language => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = language.label;
    button.dir = language.dir;

    button.addEventListener("click", () => {
      try {
        localStorage.setItem(LANGUAGE_KEY, language.code);
      } catch (e) {}

      /* Reload so every script on the page starts in the chosen language */
      location.reload();
    });

    card.appendChild(button);
  });

  document.body.appendChild(overlay);
  card.querySelector("button").focus();
}

if (!savedLanguage()) {
  onAuthStateChanged(auth, user => {
    /* Signed-in users already have an account language: never interrupt them */
    if (!user && !savedLanguage()) showPicker();
  });
}
