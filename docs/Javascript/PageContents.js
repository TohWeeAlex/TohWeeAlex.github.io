// "On this page" sidebar, loaded on every page by Imports.js.
//
// Lists the page's own headings (h1 to h4) with links to them, and highlights
// the section being read. It is built from the headings, so new sections show
// up by themselves. Pages with fewer than 3 headings don't get a sidebar.
//
// - Wide screens: sits left of the content and stays in view while scrolling.
//   The button at the top folds it away; the choice is remembered.
// - Smaller screens: a floating button in the corner opens the same list.
//
// To keep a heading out of the list, add data-no-contents to it.
//
// Uses el() and siteUrl() from Imports.js. Styles are in Style/PageContents.css.

const CONTENTS_MIN_HEADINGS = 3;
// Same width as the media queries in PageContents.css.
const contentsWideScreen = window.matchMedia("(min-width: 1200px)");

function contentsHeadings() {
  return [...document.querySelectorAll("h1, h2, h3, h4")].filter(
    (heading) =>
      !heading.closest("#NavBar, #page-contents, .terminal-backdrop, footer, [data-no-contents]") &&
      heading.textContent.trim() &&
      heading.getClientRects().length > 0
  );
}

// Gives a heading an id made from its text, unless it already has one.
function ensureHeadingId(heading) {
  if (heading.id) {
    return;
  }
  const base = heading.textContent.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "section";
  let id = base;
  for (let n = 2; document.getElementById(id); n++) {
    id = `${base}-${n}`;
  }
  heading.id = id;
}

function contentsLink(heading) {
  return el("a", { href: `#${encodeURIComponent(heading.id)}` }, [heading.textContent.trim().replace(/\s+/g, " ")]);
}

function setGroupOpen(group, open) {
  group.item.classList.toggle("open", open);
  group.button?.setAttribute("aria-expanded", String(open));
}

// Builds the list: one group per top-level heading, holding its subheadings.
function buildContentsList(headings) {
  const topLevel = Math.min(...headings.map((heading) => Number(heading.tagName[1])));
  const list = el("ul", { class: "contents-list" });
  const entries = [];
  let group = null;

  for (const heading of headings) {
    ensureHeadingId(heading);
    const link = contentsLink(heading);
    const isTop = Number(heading.tagName[1]) === topLevel;

    if (isTop || !group) {
      const item = el("li", { class: "contents-group" }, [el("div", { class: "contents-row" }, [link])]);
      group = { item, link, button: null, sublist: null };
      list.append(item);
    } else {
      if (!group.sublist) {
        const thisGroup = group;
        group.sublist = el("ul");
        group.button = el("button", {
          type: "button",
          class: "contents-expand",
          "aria-expanded": "false",
          "aria-label": `Subsections of ${group.link.textContent}`,
        });
        group.button.addEventListener("click", () => {
          setGroupOpen(thisGroup, !thisGroup.item.classList.contains("open"));
        });
        group.item.firstElementChild.append(group.button);
        group.item.append(group.sublist);
      }
      group.sublist.append(el("li", {}, [link]));
    }
    entries.push({ heading, link, group });
  }
  return { list, entries };
}

function startPageContents() {
  const headings = contentsHeadings();
  if (headings.length < CONTENTS_MIN_HEADINGS) {
    return;
  }

  const { list, entries } = buildContentsList(headings);
  const toggle = el("button", {
    type: "button",
    class: "contents-toggle",
    "aria-controls": "page-contents-nav",
  }, [el("span", { class: "contents-icon", "aria-hidden": "true" }), el("span", { class: "contents-title" }, ["On this page"])]);
  const nav = el("nav", { id: "page-contents-nav", "aria-label": "On this page" }, [list]);
  const sidebar = el("aside", { id: "page-contents" }, [toggle, nav]);

  function isOpen() {
    return document.body.classList.contains("contents-open");
  }

  function setOpen(open) {
    document.body.classList.toggle("contents-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.title = open ? "Hide page contents" : "Show page contents";
    if (open) {
      showCurrentLink();
    }
  }

  // Wide screens start with the saved choice (open if there is none). On
  // smaller screens the list covers the page, so it always starts closed.
  function setInitialOpen() {
    setOpen(contentsWideScreen.matches && localStorage.getItem("pageContents") !== "closed");
  }

  // ---- Highlight the section being read ----

  let current = null;
  let clicked = null;

  function findCurrent() {
    const line = contentsWideScreen.matches ? 120 : 160;
    let found = entries[0];
    for (const entry of entries) {
      if (entry.heading.getBoundingClientRect().top <= line) {
        found = entry;
      }
    }
    // The last sections may be too short to ever reach the top of the window.
    const page = document.documentElement;
    if (page.scrollHeight > window.innerHeight && window.scrollY + window.innerHeight >= page.scrollHeight - 2) {
      const clickedTop = clicked?.heading.getBoundingClientRect().top;
      found = clickedTop >= 0 && clickedTop < window.innerHeight ? clicked : entries[entries.length - 1];
    }
    return found;
  }

  // Scrolls the list itself, never the page, to keep the current link in view.
  function showCurrentLink() {
    if (!current) {
      return;
    }
    const linkBox = current.link.getBoundingClientRect();
    const navBox = nav.getBoundingClientRect();
    if (linkBox.top < navBox.top || linkBox.bottom > navBox.bottom) {
      nav.scrollTop += linkBox.top - navBox.top - navBox.height / 3;
    }
  }

  function updateCurrent(next = findCurrent()) {
    if (next === current) {
      return;
    }
    if (current) {
      current.link.removeAttribute("aria-current");
      current.group.item.classList.remove("current");
    }
    // Only the section being read shows its subheadings by default.
    if (current?.group !== next.group) {
      if (current) {
        setGroupOpen(current.group, false);
      }
      setGroupOpen(next.group, true);
    }
    current = next;
    current.link.setAttribute("aria-current", "location");
    current.group.item.classList.add("current");
    showCurrentLink();
  }

  // Bootstrap turns on smooth scrolling, so a click on a link scrolls past
  // other sections. The highlight goes straight to the clicked one and stays
  // there until the scrolling has stopped.
  let jumpTimer = 0;
  function waitForJumpEnd() {
    clearTimeout(jumpTimer);
    jumpTimer = setTimeout(() => {
      jumpTimer = 0;
      updateCurrent();
    }, 200);
  }

  let frame = 0;
  function queueUpdate() {
    if (jumpTimer) {
      waitForJumpEnd();
      return;
    }
    frame ||= requestAnimationFrame(() => {
      frame = 0;
      updateCurrent();
    });
  }

  // ---- Events ----

  toggle.addEventListener("click", () => {
    const open = !isOpen();
    if (contentsWideScreen.matches) {
      localStorage.setItem("pageContents", open ? "open" : "closed");
    }
    // Folding the sidebar changes the text width, so hold the reader's place.
    const before = current.heading.getBoundingClientRect().top;
    const keepPlace = contentsWideScreen.matches && window.scrollY > 0;
    setOpen(open);
    if (keepPlace) {
      window.scrollBy({ top: current.heading.getBoundingClientRect().top - before, behavior: "instant" });
    }
  });

  list.addEventListener("click", (event) => {
    const link = event.target.closest("a");
    if (!link) {
      return;
    }
    clicked = entries.find((entry) => entry.link === link);
    if (!contentsWideScreen.matches) {
      setOpen(false);
    }
    updateCurrent(clicked);
    waitForJumpEnd();
  });

  document.addEventListener("click", (event) => {
    if (!contentsWideScreen.matches && isOpen() && !sidebar.contains(event.target)) {
      setOpen(false);
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !contentsWideScreen.matches && isOpen()) {
      setOpen(false);
      toggle.focus();
    }
  });

  contentsWideScreen.addEventListener("change", setInitialOpen);
  window.addEventListener("scroll", queueUpdate, { passive: true });
  window.addEventListener("resize", queueUpdate);

  // ---- Add it to the page ----

  // Goes after the navbar, or first if the navbar isn't built yet (Imports.js
  // puts the navbar at the very top).
  const navBar = document.getElementById("NavBar");
  if (navBar) {
    navBar.after(sidebar);
  } else {
    document.body.prepend(sidebar);
  }
  document.body.classList.add("has-contents");
  setInitialOpen();
  updateCurrent();

  // Adding the sidebar moves the content, which can throw off where the browser
  // scrolled to while loading, so scroll there again. After a reload or going
  // back that is where the reader was, otherwise the section in the address.
  const placeKey = `pageContentsPlace:${window.location.pathname}`;
  window.addEventListener("pagehide", () => {
    const top = current.heading.getBoundingClientRect().top;
    sessionStorage.setItem(placeKey, JSON.stringify({ id: current.heading.id, top, scrolled: window.scrollY > 0 }));
  });

  const returning = performance.getEntriesByType("navigation")[0]?.type !== "navigate";
  const place = returning && JSON.parse(sessionStorage.getItem(placeKey));
  const target = place
    ? place.scrolled && entries.find((entry) => entry.heading.id === place.id)
    : entries.find((entry) => entry.link.hash === window.location.hash);

  function goToTarget() {
    if (place) {
      window.scrollBy({ top: target.heading.getBoundingClientRect().top - place.top, behavior: "instant" });
    } else {
      target.heading.scrollIntoView({ behavior: "instant" });
    }
  }

  if (target) {
    goToTarget();
    // Once more when everything has loaded, as fonts and images move things too.
    if (document.readyState !== "complete") {
      window.addEventListener("load", () => requestAnimationFrame(goToTarget), { once: true });
    }
  }
}

// Wait for the styles, so the page doesn't flash an unstyled list.
const contentsStyles = el("link", { rel: "stylesheet", href: siteUrl("Style/PageContents.css").href });
contentsStyles.addEventListener("load", startPageContents);
document.head.append(contentsStyles);
