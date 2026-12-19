// Easter eggs, loaded on every page by Imports.js.
//
// Egg 1, the flag hunt: a note in the browser console points to /robots.txt,
// which holds the flag in base64.
// Egg 2, the hidden terminal: flipping the light/dark switch 5 times within
// 3 seconds opens a small terminal. "submit <flag>" checks the flag from egg 1.
//
// The flag itself is not in this file, only its SHA-256 hash. To change the
// flag, update robots.txt and replace FLAG_SHA256 with the new hash, e.g.
//   echo -n 'flag{new_flag}' | sha256sum
//
// Uses el(), siteUrl() and NAV_DATA_URL from Imports.js.

const FLAG_SHA256 = "319d4935cc9ce727606949077ed48df16f2a82c8dce243018af7eebef9c9c203";
const FLIPS_TO_OPEN = 5;
const FLIP_WINDOW_MS = 3000;
const LINKEDIN_URL = "https://www.linkedin.com/in/tohtzehsuan/";

// The terminal's styles live in their own file, so they stay out of styles.scss.
document.head.append(el("link", { rel: "stylesheet", href: siteUrl("Style/EasterEggs.css").href }));

// ---- Egg 1: the note in the console ----

console.log(
  "%cHey there, curious one.",
  "font: bold 16px Verdana, sans-serif; color: white; background: rgb(29, 35, 58); padding: 6px 12px; border-radius: 6px;"
);
console.log(
  "There are two easter eggs on this site. A head start on the first: good recon starts where the web crawlers look."
);

// ---- Egg 2: the hidden terminal ----

let flips = [];

document.addEventListener("click", (event) => {
  if (!event.target.matches("#view-mode-desktop, #view-mode-mobile")) {
    return;
  }
  const now = Date.now();
  flips = flips.filter((time) => now - time < FLIP_WINDOW_MS);
  flips.push(now);
  if (flips.length >= FLIPS_TO_OPEN) {
    flips = [];
    openTerminal(event.target);
  }
});

const terminal = {
  backdrop: null,
  output: null,
  input: null,
  prompt: null,
  user: "guest",
  history: [],
  historyIndex: 0,
  opener: null,
};

function promptText() {
  return terminal.user === "root" ? "root@tohweealex:~#" : "guest@tohweealex:~$";
}

function buildTerminal() {
  const closeButton = el("button", { type: "button", class: "terminal-close", "aria-label": "Close terminal" }, ["×"]);
  closeButton.addEventListener("click", closeTerminal);

  terminal.output = el("div", { class: "terminal-output", "aria-live": "polite" });
  terminal.prompt = el("label", { class: "terminal-prompt", for: "terminal-input" }, [promptText()]);
  terminal.input = el("input", {
    id: "terminal-input",
    class: "terminal-input",
    type: "text",
    autocomplete: "off",
    autocapitalize: "off",
    spellcheck: "false",
  });
  terminal.input.addEventListener("keydown", onTerminalKey);

  const form = el("form", { class: "terminal-line" }, [terminal.prompt, terminal.input]);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    runCommand(terminal.input.value);
  });

  const panel = el("div", { class: "terminal", role: "dialog", "aria-modal": "true", "aria-label": "Hidden terminal" }, [
    el("div", { class: "terminal-bar" }, [el("span", {}, ["guest@tohweealex: ~"]), closeButton]),
    terminal.output,
    form,
  ]);
  // Clicking anywhere in the window puts the cursor back in the input.
  panel.addEventListener("click", (event) => {
    if (event.target !== closeButton) {
      terminal.input.focus();
    }
  });

  terminal.backdrop = el("div", { class: "terminal-backdrop" }, [panel]);
  terminal.backdrop.addEventListener("click", (event) => {
    if (event.target === terminal.backdrop) {
      closeTerminal();
    }
  });
  document.body.append(terminal.backdrop);

  printLine("You found the hidden terminal. Easter egg 2 of 2.");
  printLine('Type "help" to see what it can do.');
}

function openTerminal(opener) {
  terminal.opener = opener;
  // Close the mobile menu if it's open, or its focus trap would pull focus out of the terminal.
  if (window.bootstrap) {
    document.querySelectorAll(".offcanvas.show").forEach((menu) => bootstrap.Offcanvas.getInstance(menu)?.hide());
  }
  if (terminal.backdrop === null) {
    buildTerminal();
  }
  terminal.backdrop.hidden = false;
  terminal.input.focus();
}

function closeTerminal() {
  terminal.backdrop.hidden = true;
  if (terminal.opener) {
    terminal.opener.focus();
  }
}

// Adds one line to the output. Parts can be strings or elements (like links).
// Not called print(), which would replace the browser's window.print().
function printLine(...parts) {
  terminal.output.append(el("div", { class: "terminal-text" }, parts));
  terminal.output.scrollTop = terminal.output.scrollHeight;
}

function onTerminalKey(event) {
  if (event.key === "Escape") {
    closeTerminal();
  } else if (event.key === "ArrowUp" && terminal.historyIndex > 0) {
    event.preventDefault();
    terminal.historyIndex -= 1;
    terminal.input.value = terminal.history[terminal.historyIndex];
  } else if (event.key === "ArrowDown" && terminal.historyIndex < terminal.history.length) {
    event.preventDefault();
    terminal.historyIndex += 1;
    terminal.input.value = terminal.history[terminal.historyIndex] ?? "";
  }
}

async function runCommand(line) {
  const text = line.trim();
  terminal.input.value = "";
  printLine(promptText() + " " + text);
  if (text === "") {
    return;
  }
  terminal.history.push(text);
  terminal.historyIndex = terminal.history.length;

  const [name, ...args] = text.split(/\s+/);
  const command = COMMANDS[name.toLowerCase()];
  if (!command) {
    printLine(`command not found: ${name}. Type "help" for the list.`);
    return;
  }
  try {
    await command.run(args);
  } catch (error) {
    printLine(`${name}: something went wrong (${error.message})`);
  }
}

// Visible pages from nav.json, grouped by section, same as the navbar shows.
async function navSections() {
  const response = await fetch(NAV_DATA_URL);
  if (!response.ok) {
    throw new Error(`could not load the page list (HTTP ${response.status})`);
  }
  const nav = await response.json();
  return nav.sections
    .map((section) => ({ ...section, pages: section.pages.filter((page) => !page.hidden) }))
    .filter((section) => section.pages.length > 0);
}

async function sha256Hex(text) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

const COMMANDS = {
  help: {
    about: "show this list",
    run() {
      for (const [name, command] of Object.entries(COMMANDS)) {
        if (command.about) {
          printLine(`${name.padEnd(8)} ${command.about}`);
        }
      }
    },
  },
  whoami: {
    about: "who you are logged in as",
    run() {
      printLine(terminal.user);
    },
  },
  ls: {
    about: "list sections, or the pages in one (ls Cybersecurity)",
    async run(args) {
      const sections = await navSections();
      if (args.length === 0) {
        printLine(sections.map((section) => section.label + "/").join("  "));
        return;
      }
      const wanted = args.join(" ").replace(/\/$/, "").toLowerCase();
      const section = sections.find((item) => item.label.toLowerCase() === wanted);
      if (!section) {
        printLine(`ls: no such section: ${args.join(" ")}`);
        return;
      }
      for (const page of section.pages) {
        printLine(page.label);
      }
    },
  },
  open: {
    about: "go to a page by name (open Pentesting, open home)",
    async run(args) {
      const wanted = args.join(" ").toLowerCase();
      if (wanted === "") {
        printLine("open: which page? Try ls to see them.");
        return;
      }
      if (wanted === "home") {
        window.location.href = siteUrl("index.htm").href;
        return;
      }
      const pages = (await navSections()).flatMap((section) => section.pages);
      const page = pages.find((item) => item.label.toLowerCase() === wanted);
      if (!page) {
        printLine(`open: no page called ${args.join(" ")}`);
        return;
      }
      window.location.href = siteUrl(page.path).href;
    },
  },
  lights: {
    about: "switch between light and dark mode",
    run() {
      viewChange();
      printLine(`Lights ${localStorage.getItem("viewMode") === "dark" ? "off" : "on"}.`);
    },
  },
  hint: {
    about: "a nudge towards the flag",
    run() {
      printLine("Websites leave notes for search engine crawlers. Have a look at /robots.txt.");
    },
  },
  submit: {
    about: "check a flag (submit flag{...})",
    async run(args) {
      const guess = args.join(" ");
      if (guess === "") {
        printLine("submit: usage: submit flag{...}");
        return;
      }
      if (!window.crypto || !crypto.subtle) {
        printLine("submit: this browser can't check flags here. Try the live site over https.");
        return;
      }
      if ((await sha256Hex(guess)) !== FLAG_SHA256) {
        printLine("Not quite. Type hint if you're stuck.");
        return;
      }
      terminal.user = "root";
      terminal.prompt.textContent = promptText();
      printLine("Correct! You found both easter eggs and got root.");
      printLine(
        "Tell me how you got here on ",
        el("a", { href: LINKEDIN_URL, target: "_blank", rel: "noopener" }, ["LinkedIn"]),
        "."
      );
    },
  },
  sudo: {
    run() {
      printLine(`${terminal.user} is not in the sudoers file. This incident will be reported.`);
    },
  },
  rm: {
    run() {
      printLine("rm: permission denied. Nice try though.");
    },
  },
  clear: {
    about: "clear the screen",
    run() {
      terminal.output.replaceChildren();
    },
  },
  exit: {
    about: "close the terminal",
    run() {
      closeTerminal();
    },
  },
};
