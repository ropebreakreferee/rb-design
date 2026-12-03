// Static docs builder: docs/src/pages/**/*.html → docs/site/**/*.html
//
// Page front matter is an HTML comment at the top of the file:
//   <!--
//   title: Modal
//   description: One-line summary
//   section: Components
//   order: 10
//   -->
//
// Custom blocks (processed as text, before anything else):
//   <x-example [class="…"] [title="…"]>…</x-example>  live preview + source
//   <x-code [lang="html|scss|css|bash"]>…</x-code>       source only
//   <x-callout [type="info|warning|danger"]>…</x-callout>
//   <x-toc></x-toc>                                      "On this page" list from <h2 id>

import {
  readdirSync,
  readFileSync,
  writeFileSync,
  mkdirSync,
  cpSync,
  statSync,
  existsSync,
  rmSync,
} from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const srcDir = join(root, "docs/src");
const pagesDir = join(srcDir, "pages");
const outDir = join(root, "docs/site");

const SECTIONS = [
  "Getting started",
  "Customize",
  "Layout",
  "Content",
  "Forms",
  "Components",
  "Helpers",
  "Utilities",
  "Brand",
];

const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const bsVersion = JSON.parse(
  readFileSync(join(root, "node_modules/bootstrap/package.json"), "utf8"),
).version;

// ---------- helpers ----------------------------------------------------------

const escapeHtml = (s) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function dedent(text) {
  const lines = text.replace(/^\n+/, "").replace(/\s+$/, "").split("\n");
  const indents = lines.filter((l) => l.trim()).map((l) => l.match(/^\s*/)[0].length);
  const min = indents.length ? Math.min(...indents) : 0;
  return lines.map((l) => l.slice(min)).join("\n");
}

function parseAttrs(str) {
  const attrs = {};
  const re = /([a-zA-Z-]+)(?:="([^"]*)")?/g;
  let m;
  while ((m = re.exec(str || ""))) attrs[m[1]] = m[2] ?? true;
  return attrs;
}

// Minimal tokenizer-based highlighter (no runtime JS in the docs).
function highlightHtml(src) {
  let out = "";
  let i = 0;
  while (i < src.length) {
    if (src.startsWith("<!--", i)) {
      const end = src.indexOf("-->", i);
      const stop = end === -1 ? src.length : end + 3;
      out += `<span class="tok-c">${escapeHtml(src.slice(i, stop))}</span>`;
      i = stop;
      continue;
    }
    if (src[i] === "<") {
      const end = src.indexOf(">", i);
      const stop = end === -1 ? src.length : end + 1;
      const tag = src.slice(i, stop);
      const m = tag.match(/^<(\/?)([a-zA-Z][\w:-]*)([\s\S]*?)(\/?)>$/);
      if (!m) {
        out += escapeHtml(tag);
      } else {
        const [, slash, name, rest, selfClose] = m;
        const attrs = rest.replace(
          /([^\s=]+)(\s*=\s*)("[^"]*"|'[^']*'|[^\s"']+)?/g,
          (all, n, eq, v) =>
            `<span class="tok-a">${escapeHtml(n)}</span>${eq ? escapeHtml(eq) : ""}${
              v ? `<span class="tok-s">${escapeHtml(v)}</span>` : ""
            }`,
        );
        out += `<span class="tok-p">&lt;${slash}</span><span class="tok-t">${escapeHtml(name)}</span>${attrs}<span class="tok-p">${selfClose}&gt;</span>`;
      }
      i = stop;
      continue;
    }
    const next = src.indexOf("<", i);
    const stop = next === -1 ? src.length : next;
    out += escapeHtml(src.slice(i, stop));
    i = stop;
  }
  return out;
}

function highlightCss(src) {
  return escapeHtml(src)
    .replace(/(\/\/[^\n]*|\/\*[\s\S]*?\*\/)/g, '<span class="tok-c">$1</span>')
    .replace(/(^|\n)(\s*)(\$[\w-]+)/g, '$1$2<span class="tok-a">$3</span>')
    .replace(/(^|\n)(\s*)(--[\w-]+)/g, '$1$2<span class="tok-a">$3</span>')
    .replace(/(@[\w-]+)/g, '<span class="tok-t">$1</span>')
    .replace(/(&quot;[^&]*?&quot;|'[^']*')/g, '<span class="tok-s">$1</span>');
}

function highlight(lang, src) {
  if (lang === "html") return highlightHtml(src);
  if (lang === "scss" || lang === "css") return highlightCss(src);
  return escapeHtml(src);
}

function codeBlock(lang, src) {
  return `<pre class="docs-code" tabindex="0"><code class="language-${lang}">${highlight(lang, src)}</code></pre>`;
}

let exampleCounter = 0;

function renderBlocks(html) {
  html = html.replace(/<x-example([^>]*)>([\s\S]*?)<\/x-example>/g, (_, attrStr, body) => {
    const attrs = parseAttrs(attrStr);
    const code = dedent(body);
    const id = `example-${++exampleCounter}`;
    const title = attrs.title ? `<div class="docs-example-title">${attrs.title}</div>` : "";
    const cls = attrs.class ? ` ${attrs.class}` : "";
    const codeHtml = attrs["hide-code"]
      ? ""
      : `<details class="docs-example-code collapse" ${attrs["open-code"] === undefined ? "" : "open"}><summary class="btn btn-sm btn-link">HTML</summary>${codeBlock("html", code)}</details>`;
    return `<div class="docs-example" id="${id}">${title}<div class="docs-example-preview${cls}">\n${code}\n</div>${codeHtml}</div>`;
  });

  html = html.replace(/<x-code([^>]*)>([\s\S]*?)<\/x-code>/g, (_, attrStr, body) => {
    const attrs = parseAttrs(attrStr);
    return codeBlock(attrs.lang || "html", dedent(body));
  });

  html = html.replace(/<x-callout([^>]*)>([\s\S]*?)<\/x-callout>/g, (_, attrStr, body) => {
    const attrs = parseAttrs(attrStr);
    const type = attrs.type || "info";
    return `<div class="docs-callout docs-callout-${type}">${dedent(body)}</div>`;
  });

  return html;
}

function parseFrontMatter(src) {
  const m = src.match(/^\s*<!--([\s\S]*?)-->/);
  const meta = {};
  if (m) {
    for (const line of m[1].split("\n")) {
      const mm = line.match(/^\s*([a-zA-Z-]+):\s*(.*)$/);
      if (mm) meta[mm[1]] = mm[2].trim();
    }
  }
  return { meta, body: m ? src.slice(m[0].length) : src };
}

function slugFromPath(file) {
  const rel = relative(pagesDir, file).split(sep).join("/");
  return rel.replace(/\.html$/, "");
}

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else if (name.endsWith(".html")) out.push(p);
  }
  return out;
}

function toc(body) {
  // Headings inside live examples (modal titles etc.) are not page sections
  body = body.replace(/<div class="docs-example"[\s\S]*?<\/details><\/div>/g, "");
  const items = [];
  const re = /<h2[^>]*\sid="([^"]+)"[^>]*>([\s\S]*?)<\/h2>/g;
  let m;
  while ((m = re.exec(body))) items.push({ id: m[1], text: m[2].replace(/<[^>]+>/g, "") });
  if (!items.length) return "";
  return `<nav class="docs-toc" aria-label="On this page"><strong class="docs-toc-title">On this page</strong><ul class="nav flex-column">${items
    .map((i) => `<li class="nav-item"><a class="nav-link" href="#${i.id}">${i.text}</a></li>`)
    .join("")}</ul></nav>`;
}

// ---------- collect pages ----------------------------------------------------

const pages = walk(pagesDir).map((file) => {
  const raw = readFileSync(file, "utf8");
  const { meta, body } = parseFrontMatter(raw);
  const slug = slugFromPath(file);
  if (!meta.title) throw new Error(`Missing title in ${file}`);
  return {
    file,
    slug,
    url: slug === "index" ? "index.html" : `${slug}.html`,
    depth: slug.split("/").length - 1,
    title: meta.title,
    description: meta.description || "",
    section: meta.section || "",
    order: Number(meta.order || 999),
    body,
  };
});

const bySection = new Map();
for (const p of pages) {
  if (!p.section) continue;
  if (!bySection.has(p.section)) bySection.set(p.section, []);
  bySection.get(p.section).push(p);
}
for (const list of bySection.values())
  list.sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));

const sectionOrder = [...SECTIONS, ...[...bySection.keys()].filter((s) => !SECTIONS.includes(s))];

// ---------- layout -----------------------------------------------------------

function sidebar(current) {
  const prefix = "../".repeat(current.depth);
  return sectionOrder
    .filter((s) => bySection.has(s))
    .map((s) => {
      const items = bySection
        .get(s)
        .map(
          (p) =>
            `<li class="nav-item"><a class="nav-link${p === current ? " active" : ""}" href="${prefix}${p.url}"${
              p === current ? ' aria-current="page"' : ""
            }>${p.title}</a></li>`,
        )
        .join("");
      const open = s === current.section ? " open" : "";
      return `<details class="docs-sidebar-group" name="docs-sidebar"${open}><summary class="docs-sidebar-heading">${s}</summary><ul class="nav flex-column">${items}</ul></details>`;
    })
    .join("");
}

function layout(page, content) {
  const prefix = "../".repeat(page.depth);
  const isHome = page.slug === "index";
  const header = isHome
    ? ""
    : `<header class="docs-page-header"><p class="docs-eyebrow">${page.section}</p><h1 class="docs-title">${page.title}</h1>${
        page.description ? `<p class="lead">${escapeHtml(page.description)}</p>` : ""
      }</header>`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<title>${escapeHtml(page.title)} · rb-bootstrap</title>
<meta name="description" content="${escapeHtml(page.description)}">
<link rel="icon" href="${prefix}assets/icons/favicon.svg" type="image/svg+xml">
<link rel="icon" href="${prefix}assets/icons/favicon-32.png" sizes="32x32">
<link rel="stylesheet" href="${prefix}assets/rb-bootstrap.css">
<link rel="stylesheet" href="${prefix}assets/docs.css">
</head>
<body class="docs-body">
<a class="visually-hidden-focusable" href="#docs-main">Skip to main content</a>
<nav class="navbar navbar-expand-lg docs-navbar" data-bs-theme="dark" aria-label="Site">
  <div class="container-fluid">
    <a class="navbar-brand" href="${prefix}index.html"><img src="${prefix}assets/rb-banner.svg" alt="RopeBreak.net" width="105" height="36"> <span class="docs-brand-text">rb-bootstrap</span></a>
    <div class="d-flex align-items-center gap-3 ms-auto order-lg-last">
      <fieldset class="color-mode-toggle btn-group btn-group-sm" aria-label="Color mode">
        <legend class="visually-hidden">Color mode</legend>
        <input type="radio" class="btn-check color-mode-check" name="color-mode" value="auto" id="docs-cm-auto" autocomplete="off" checked>
        <label class="btn btn-outline-light" for="docs-cm-auto" title="Follow the system setting">Auto</label>
        <input type="radio" class="btn-check color-mode-check" name="color-mode" value="light" id="docs-cm-light" autocomplete="off">
        <label class="btn btn-outline-light" for="docs-cm-light">Light</label>
        <input type="radio" class="btn-check color-mode-check" name="color-mode" value="dark" id="docs-cm-dark" autocomplete="off">
        <label class="btn btn-outline-light" for="docs-cm-dark">Dark</label>
      </fieldset>
      <button class="navbar-toggler d-lg-none" type="button" popovertarget="docs-sidebar" aria-label="Toggle docs navigation"><span class="navbar-toggler-icon"></span></button>
    </div>
    <div class="navbar-collapse show d-none d-lg-flex me-lg-4">
      <ul class="navbar-nav ms-auto">
        <li class="nav-item"><a class="nav-link" href="${prefix}getting-started/introduction.html">Docs</a></li>
        <li class="nav-item"><a class="nav-link" href="${prefix}getting-started/no-javascript.html">No JS</a></li>
        <li class="nav-item"><a class="nav-link" href="${prefix}brand/overview.html">Brand</a></li>
        <li class="nav-item"><span class="nav-link disabled">v${pkg.version} · Bootstrap ${bsVersion}</span></li>
      </ul>
    </div>
  </div>
</nav>
<div class="docs-layout">
  <aside class="offcanvas-lg offcanvas-start docs-sidebar" popover id="docs-sidebar" aria-label="Docs navigation">
    <div class="offcanvas-header">
      <strong class="offcanvas-title">Navigate</strong>
      <button type="button" class="btn-close" popovertarget="docs-sidebar" popovertargetaction="hide" aria-label="Close"></button>
    </div>
    <div class="offcanvas-body">
      <nav class="docs-sidebar-nav">${sidebar(page)}</nav>
    </div>
  </aside>
  <main class="docs-main" id="docs-main">
    ${header}
    <div class="docs-content">
    ${content}
    </div>
    <footer class="docs-footer">
      <p>Built with rb-bootstrap v${pkg.version} on Bootstrap ${bsVersion}. Zero JavaScript on this page — every interactive demo is native HTML and CSS.</p>
    </footer>
  </main>
</div>
</body>
</html>
`;
}

// ---------- write ------------------------------------------------------------

// Start clean so files deleted from docs/src do not linger in the build.
rmSync(outDir, { recursive: true, force: true });
mkdirSync(join(outDir, "assets"), { recursive: true });
cpSync(join(srcDir, "assets"), join(outDir, "assets"), { recursive: true });
const cssSrc = join(root, "dist/rb-bootstrap.css");
if (!existsSync(cssSrc)) throw new Error("dist/rb-bootstrap.css missing — run build:css first");
cpSync(cssSrc, join(outDir, "assets/rb-bootstrap.css"));
cpSync(join(root, "dist/rb-bootstrap.min.css"), join(outDir, "assets/rb-bootstrap.min.css"));
cpSync(join(root, "fonts"), join(outDir, "assets/fonts"), { recursive: true });
for (const icon of ["favicon.svg", "favicon-32.png"]) {
  cpSync(join(root, "assets/icons", icon), join(outDir, "assets/icons", icon));
}

for (const page of pages) {
  exampleCounter = 0;
  let content = renderBlocks(page.body);
  content = content.replace(/<x-toc><\/x-toc>/g, toc(content));
  const out = join(outDir, page.url);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, layout(page, content));
}

writeFileSync(
  join(outDir, "pages.json"),
  JSON.stringify(
    pages.map(({ slug, url, title, section, order }) => ({ slug, url, title, section, order })),
    null,
    2,
  ),
);

console.log(`docs: ${pages.length} pages → docs/site/`);
