# TohWeeAlex.github.io

Source of my portfolio site, published with GitHub Pages from the `docs` folder.

## Layout

- `docs/index.htm`: the landing page.
- `docs/Webpages/NNN_Section/`: every other page, one `.htm` file each.
- `docs/Elements/nav.json`: the navbar's sections and pages. `Javascript/Imports.js` builds the navbar from it on every page.
- `docs/Elements/headers.html`: a starting point for a new page, with the shared `<head>`.
- `docs/Javascript/`: `LightDarkMode.js` (light/dark switch), `Imports.js` (navbar), `EasterEggs.js`, `PageContents.js` (the "On this page" sidebar, built from each page's headings; add `data-no-contents` to a heading to leave it out), and scripts for single pages.
- `docs/Style/styles.scss`: site styles. Prepros compiles it to `styles.css`, so edit the `.scss` file.

## Adding a page

1. Copy `docs/Elements/headers.html` into a new file in `docs/Webpages/NNN_Section/` and change the title.
2. Add the page to `docs/Elements/nav.json`.

## Previewing locally

The navbar is loaded with `fetch`, which browsers block for pages opened straight from disk, so use a local web server:

```
cd docs
python -m http.server 8000
```

Then open http://localhost:8000/index.htm.
