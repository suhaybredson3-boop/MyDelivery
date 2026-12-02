
/* =================================
   MY DELIVERY - THEME SYSTEM
================================= */

const THEME_KEY = "myDeliveryTheme";

const systemTheme = window.matchMedia(
  "(prefers-color-scheme: dark)"
);

// Get saved theme
function getSavedTheme() {
  try {
    return localStorage.getItem(THEME_KEY) || "system";
  } catch {
    return "system";
  }
}

// Detect actual theme
function getActiveTheme(mode) {
  if (mode === "system") {
    return systemTheme.matches ? "dark" : "light";
  }

  return mode;
}

// Apply theme
function applyTheme(mode = getSavedTheme()) {
  const activeTheme = getActiveTheme(mode);

  document.documentElement.setAttribute(
    "data-theme",
    activeTheme
  );

  document.documentElement.style.colorScheme = activeTheme;

  const meta = document.querySelector(
    'meta[name="theme-color"]'
  );

  if (meta) {
    meta.content = activeTheme === "dark"
      ? "#101a14"
      : "#168b45";
  }

  // Update selected theme buttons
  document.querySelectorAll("[data-theme-mode]").forEach(button => {
    const selected = button.dataset.themeMode === mode;

    button.classList.toggle("active", selected);
    button.setAttribute("aria-pressed", String(selected));
  });
}

// Change theme
function setTheme(mode) {
  if (!["light", "dark", "system"].includes(mode)) {
    return;
  }

  try {
    localStorage.setItem(THEME_KEY, mode);
  } catch {}

  applyTheme(mode);
}

// Listen to system theme changes
systemTheme.addEventListener("change", () => {
  if (getSavedTheme() === "system") {
    applyTheme("system");
  }
});

// Connect theme buttons
function connectThemeButtons() {
  document.querySelectorAll("[data-theme-mode]").forEach(button => {
    button.addEventListener("click", () => {
      setTheme(button.dataset.themeMode);
    });
  });

  applyTheme();
}

// Start theme
applyTheme();

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", connectThemeButtons);
} else {
  connectThemeButtons();
}

// Public functions
window.MyDeliveryTheme = {
  getSavedTheme,
  getActiveTheme,
  applyTheme,
  setTheme
};
