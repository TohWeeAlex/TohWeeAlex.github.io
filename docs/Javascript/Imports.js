// External resources importer
//
// Builds the navbar (desktop and mobile) from Elements/nav.json, so every page
// is listed in one place. To add, rename, reorder or hide a page, edit nav.json:
//
//   {
//     "home": { "label": "Home", "path": "index.htm" },
//     "sections": [
//       { "label": "Cybersecurity", "pages": [
//           { "label": "Pentesting", "path": "Webpages/003_Cybersecurity/001_Pentesting.htm" },
//           { "label": "VulnVMs", "path": "Webpages/003_Cybersecurity/003_VulnVMs.htm", "hidden": true }
//       ] }
//     ]
//   }
//
// Paths are relative to the site root (the docs folder), so the same nav works
// on the home page and on pages at any folder depth. "hidden": true keeps a
// page out of the nav without deleting it. A section with no visible pages is
// left out too.

// The site root is the folder above Javascript/, worked out from this script's
// own URL. document.currentScript is only set while the script first runs.
const SITE_ROOT = new URL("../", document.currentScript.src);
const NAV_DATA_URL = new URL("Elements/nav.json", SITE_ROOT);

// Turns a path from nav.json into a full URL.
function siteUrl(path) {
  return new URL(path, SITE_ROOT);
}

// True when a nav path points at the page currently open. A URL ending in "/"
// (like the bare site address) is serving index.htm.
function isCurrentPage(path) {
  let here = window.location.pathname;
  if (here.endsWith("/")) {
    here += "index.htm";
  }
  return siteUrl(path).pathname === here;
}

// Small helper to create an element with attributes and children. Text is
// added with textContent, never as HTML, so labels can't inject markup.
function el(tag, attributes = {}, children = []) {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) {
    element.setAttribute(name, value);
  }
  for (const child of children) {
    element.append(typeof child === "string" ? document.createTextNode(child) : child);
  }
  return element;
}

// Link to a page, marked with aria-current when it's the page being viewed.
function pageLink(className, page) {
  const link = el("a", { class: className, href: siteUrl(page.path).href }, [page.label]);
  if (isCurrentPage(page.path)) {
    link.setAttribute("aria-current", "page");
  }
  return link;
}

// Light/dark mode switch, shared by both navbars.
function viewModeSwitch(suffix) {
  const input = el("input", {
    class: "form-check-input",
    type: "checkbox",
    name: "darkmode",
    id: `view-mode-${suffix}`,
    value: "yes",
  });
  input.addEventListener("click", viewChange);
  return el("div", { class: "form-check form-switch float-end" }, [
    input,
    el("label", { class: "form-check-label view-mode-display", id: `mode-text-${suffix}`, for: `view-mode-${suffix}` }, ["Light Mode"]),
  ]);
}

// Desktop navbar: dropdowns open on hover (see styles.scss).
function buildDesktopNav(nav, sections) {
  const menu = el("ul", { class: "navbar-nav" }, [
    el("li", { class: "nav-item" }, [pageLink("nav-link", nav.home)]),
  ]);
  for (const section of sections) {
    menu.append(
      el("li", { class: "nav-item dropdown" }, [
        el("a", { class: "nav-link dropdown-toggle", "data-bs-toggle": "dropdown" }, [section.label]),
        el("ul", { class: "dropdown-menu fade-down" },
          section.pages.map((page) => el("li", {}, [pageLink("dropdown-item", page)]))),
      ])
    );
  }
  return el("nav", { class: "navbar navbar-expand-sm rounded-4 light-mode d-md-block d-none", id: "nav-desktop" }, [
    el("div", { class: "container-fluid" }, [menu, viewModeSwitch("desktop")]),
  ]);
}

// Mobile navbar: a menu button that opens a side panel (Bootstrap offcanvas).
function buildMobileNav(nav, sections) {
  const menu = el("ul", { class: "navbar-nav justify-content-end flex-grow-1 pe-3" }, [
    el("li", { class: "nav-item" }, [pageLink("nav-link active", nav.home)]),
  ]);
  for (const section of sections) {
    menu.append(
      el("li", { class: "nav-item dropdown" }, [
        el("a", { class: "nav-link dropdown-toggle", href: "#", role: "button", "data-bs-toggle": "dropdown", "aria-expanded": "false" }, [section.label]),
        el("ul", { class: "dropdown-menu border border-1" },
          section.pages.map((page) => el("li", {}, [pageLink("dropdown-item", page)]))),
      ])
    );
  }

  const menuButton = el("button", {
    class: "navbar-toggler",
    type: "button",
    "data-bs-toggle": "offcanvas",
    "data-bs-target": "#offcanvasDarkNavbar",
    "aria-controls": "offcanvasDarkNavbar",
    "aria-label": "Toggle navigation",
  }, [el("span", { class: "navbar-toggler-icon" })]);

  const panel = el("div", {
    class: "offcanvas offcanvas-start text-bg-dark",
    tabindex: "-1",
    id: "offcanvasDarkNavbar",
    "aria-labelledby": "offcanvasDarkNavbarLabel",
  }, [
    el("div", { class: "offcanvas-header" }, [
      el("h5", { class: "offcanvas-title", id: "offcanvasDarkNavbarLabel" }, ["Navigate"]),
      el("button", { type: "button", class: "btn-close ms-3", "data-bs-dismiss": "offcanvas", "aria-label": "Close" }),
    ]),
    el("hr", { class: "p-0 m-0" }),
    el("div", { class: "offcanvas-body" }, [menu]),
  ]);

  return el("nav", { class: "navbar navbar-dark bg-dark fixed-top d-md-none d-block", id: "nav-mobile" }, [
    el("div", { class: "container-fluid" }, [menuButton, viewModeSwitch("mobile"), panel]),
  ]);
}

// Fetches nav.json, builds both navbars and adds them to the top of the page.
async function getNavBar() {
  const response = await fetch(NAV_DATA_URL);
  if (!response.ok) {
    throw new Error(`Could not load ${NAV_DATA_URL} (HTTP ${response.status})`);
  }
  const nav = await response.json();

  // Leave out hidden pages, then any section left with no pages.
  const sections = nav.sections
    .map((section) => ({ ...section, pages: section.pages.filter((page) => !page.hidden) }))
    .filter((section) => section.pages.length > 0);

  const navBar = el("div", { id: "NavBar" }, [buildDesktopNav(nav, sections), buildMobileNav(nav, sections)]);
  document.body.insertBefore(navBar, document.body.firstElementChild);
  // Give the new navbar the saved light/dark mode (LightDarkMode.js).
  initialMode();
}

// Load the easter eggs (see EasterEggs.js) on every page.
document.head.append(el("script", { src: siteUrl("Javascript/EasterEggs.js").href }));

// Load the "On this page" sidebar (see PageContents.js) on every page.
document.head.append(el("script", { src: siteUrl("Javascript/PageContents.js").href }));

// Build the nav once the page has been read. Pages load this script with
// "defer", so that is normally already the case when it runs.
function startNavBar() {
  getNavBar().catch((error) => console.error("Navbar:", error));
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", startNavBar);
} else {
  startNavBar();
}
