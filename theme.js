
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
    const saved = localStorage.getItem(THEME_KEY);

    return ["light", "dark", "system"].includes(saved)
      ? saved
      : "system";

  } catch {
    return "system";
  }
}

// Detect actual theme
function getActiveTheme(mode = getSavedTheme()) {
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
  } catch (error) {
    console.warn("Theme preference could not be saved:", error);
  }

  applyTheme(mode);
}

// Listen to system theme changes
function handleSystemThemeChange() {
  if (getSavedTheme() === "system") {
    applyTheme("system");
  }
}

if (typeof systemTheme.addEventListener === "function") {
  systemTheme.addEventListener("change", handleSystemThemeChange);
} else if (typeof systemTheme.addListener === "function") {
  systemTheme.addListener(handleSystemThemeChange);
}

// Connect theme buttons
function connectThemeButtons() {
  document.querySelectorAll("[data-theme-mode]").forEach(button => {
    if (button.dataset.themeConnected === "true") return;

    button.dataset.themeConnected = "true";

    button.addEventListener("click", () => {
      setTheme(button.dataset.themeMode);
    });
  });

  applyTheme();
}

// Start theme immediately
applyTheme();

if (document.readyState === "loading") {
  document.addEventListener(
    "DOMContentLoaded",
    connectThemeButtons,
    { once: true }
  );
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
