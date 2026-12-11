/* MY DELIVERY — shared UI helpers: button feedback + "Coming Soon" in 7 languages */
(function () {
  "use strict";

  var SOON = {
    so: { toast: "Dhawaan ayuu imanayaa!", badge: "DHAWAAN" },
    en: { toast: "Coming Soon!", badge: "SOON" },
    ar: { toast: "قريباً!", badge: "قريباً" },
    fr: { toast: "Bientôt disponible !", badge: "BIENTÔT" },
    tr: { toast: "Çok yakında!", badge: "YAKINDA" },
    es: { toast: "¡Próximamente!", badge: "PRONTO" },
    sw: { toast: "Inakuja hivi karibuni!", badge: "HIVI KARIBUNI" }
  };

  function lang() {
    var l = "so";
    try { l = (localStorage.getItem("myDeliveryLanguage") || "so").toLowerCase(); } catch (e) {}
    return SOON[l] ? l : "so";
  }

  var toastEl = null, toastTimer = null;
  function toast(text) {
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.id = "mdToast";
      toastEl.setAttribute("role", "status");
      toastEl.setAttribute("aria-live", "polite");
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = text;
    toastEl.dir = lang() === "ar" ? "rtl" : "ltr";
    void toastEl.offsetWidth;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("show"); }, 2400);
  }

  function comingSoon() { toast(SOON[lang()].toast); }

  function paintBadges() {
    var t = SOON[lang()].badge;
    document.querySelectorAll(".soon-tag,.soon-badge").forEach(function (el) { el.textContent = t; });
  }

  function pop(el, cls, ms) {
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
    setTimeout(function () { el.classList.remove(cls); }, ms);
  }

  // Click feedback by delegation (works for cards rendered later)
  document.addEventListener("click", function (e) {
    var t = e.target;
    if (!t || !t.closest) return;

    var soon = t.closest("[data-coming-soon]");
    if (soon) {
      e.preventDefault();
      e.stopImmediatePropagation();
      comingSoon();
      return;
    }
    var fav = t.closest(".favBtn");
    if (fav) pop(fav, "md-pop", 450);
    var cart = t.closest(".cartBtn");
    if (cart) pop(cart, "md-added", 450);
  }, true);

  // Bump badges whenever their number changes
  function watchBadges() {
    if (!window.MutationObserver) return;
    var mo = new MutationObserver(function (list) {
      list.forEach(function (m) {
        var el = m.target.nodeType === 3 ? m.target.parentElement : m.target;
        if (el && el.classList && (el.classList.contains("cartBadge") || el.classList.contains("badgeCount"))) pop(el, "md-bump", 400);
      });
    });
    document.querySelectorAll(".cartBadge,.badgeCount").forEach(function (b) {
      mo.observe(b, { childList: true, characterData: true, subtree: true });
    });
  }

  function init() { paintBadges(); watchBadges(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
  window.addEventListener("storage", function (e) { if (e.key === "myDeliveryLanguage") paintBadges(); });

  window.MyDeliveryUI = { comingSoon: comingSoon, toast: toast, repaint: paintBadges };
})();
