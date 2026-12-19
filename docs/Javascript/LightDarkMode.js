// Light/dark mode.
//
// Loaded in the <head> of every page, before the page is drawn, so it can
// mark <html> with the saved mode straight away (styles.scss uses that to
// paint the right background colour first, instead of flashing the wrong one).
// Once the page has loaded it adds the mode's classes to the elements below.
// Imports.js calls initialMode() again after it adds the navbar.
//
// The choice is saved in localStorage as "viewMode": "light" or "dark".
// No saved choice means light mode.

// [elements, classes they get in dark mode, classes they get in light mode]
const VIEW_MODE_CLASSES = [
  ["body", "dark-mode", "light-mode"],
  ["nav.navbar", "dark-mode", "light-mode"],
  ["nav.fixed-top", "bg-dark navbar-dark", "bg-body-tertiary"],
  ["a.nav-link", "text-light", "text-dark"],
  ["nav .dropdown-menu", "text-bg-dark", ""],
  ["nav .dropdown-item", "text-light", ""],
  ["nav .offcanvas", "text-bg-dark", ""],
  ["nav .btn-close", "btn-close-white", ""],
  [".border", "border-light", "border-dark"],
  [".dropzone", "dark-mode", "light-mode"],
  ["table", "dark-mode", "light-mode"],
  ["pre", "", "light-mode"],
];

function savedViewMode() {
  return localStorage.getItem("viewMode") === "dark" ? "dark" : "light";
}

function splitClasses(classes) {
  return classes.split(" ").filter(Boolean);
}

function applyViewMode(mode) {
  const dark = mode === "dark";
  document.documentElement.dataset.viewMode = mode;

  for (const [selector, darkClasses, lightClasses] of VIEW_MODE_CLASSES) {
    const add = splitClasses(dark ? darkClasses : lightClasses);
    const remove = splitClasses(dark ? lightClasses : darkClasses);
    for (const element of document.querySelectorAll(selector)) {
      element.classList.remove(...remove);
      element.classList.add(...add);
    }
  }

  // The switch and its label, in both navbars (the navbar may not be built yet).
  for (const label of document.querySelectorAll(".view-mode-display")) {
    label.textContent = dark ? "Dark Mode" : "Light Mode";
  }
  for (const input of document.querySelectorAll("#view-mode-desktop, #view-mode-mobile")) {
    input.checked = dark;
  }

  // Art gallery: show the version of the Shylily artwork that matches the mode.
  document.getElementById("shylily-light")?.toggleAttribute("hidden", dark);
  document.getElementById("shylily-dark")?.toggleAttribute("hidden", !dark);

  // Landing page: the greeting lights up as a neon sign in dark mode (Neon.css).
  document.getElementById("intro-primary")?.classList.toggle("neon", dark);
}

function darkMode() {
  localStorage.setItem("viewMode", "dark");
  applyViewMode("dark");
}

function lightMode() {
  localStorage.setItem("viewMode", "light");
  applyViewMode("light");
}

// Flips between light and dark mode. Called by the navbar switch.
function viewChange() {
  if (savedViewMode() === "dark") {
    lightMode();
  } else {
    darkMode();
  }
}

// Applies the saved mode to everything on the page.
function initialMode() {
  applyViewMode(savedViewMode());
}

document.documentElement.dataset.viewMode = savedViewMode();
document.addEventListener("DOMContentLoaded", initialMode);
