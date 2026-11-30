// Smoke tests for the compiled theme and the built docs. No test framework:
// each check throws on failure; the process exits non-zero.
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, resolve, dirname, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
let failures = 0;
const check = (name, ok, detail = "") => {
  if (ok) console.log(`  ok   ${name}`);
  else {
    failures++;
    console.log(`  FAIL ${name}${detail ? ` — ${detail}` : ""}`);
  }
};

console.log("css");
const css = readFileSync(join(root, "dist/rb-bootstrap.css"), "utf8");
check(
  "display face is self-hosted at 700 and 800",
  /@font-face \{\s*font-family: "Big Shoulders Display";\s*font-style: normal;\s*font-weight: 700;\s*font-display: swap;\s*src: url\("fonts\/big-shoulders-display-700\.woff2"\) format\("woff2"\);/.test(
    css,
  ) &&
    /font-weight: 800;\s*font-display: swap;\s*src: url\("fonts\/big-shoulders-display-800\.woff2"\) format\("woff2"\);/.test(
      css,
    ),
);
check(
  "no Google Fonts request in the compiled CSS",
  !/fonts\.googleapis\.com|fonts\.gstatic\.com/.test(css),
);
check(
  "font files and OFL license ship with the package",
  ["big-shoulders-display-700.woff2", "big-shoulders-display-800.woff2", "OFL.txt"].every((name) =>
    existsSync(join(root, "fonts", name)),
  ),
);
check(
  "no stray Sass list parentheses in font vars",
  !/font-display: "Big Shoulders Display", \(/.test(css),
);
check("no 'null' or 'undefined' literals", !/:\s*(null|undefined)\s*;/.test(css));
check("primary is gold-700 in light", /--bs-primary: #b8941f;/.test(css));
check(
  "primary swaps to gold-500 in dark",
  /\[data-bs-theme=dark\],[^{]*\{[^}]*--bs-primary: #d4af37;/.test(css),
);
check(
  "auto dark via prefers-color-scheme",
  /@media \(prefers-color-scheme: dark\) \{\n  :root:not\(\[data-bs-theme=light\]\)/.test(css),
);
check(
  "token compat layer present",
  /--color-accent: var\(--bs-primary\);/.test(css) && /--space-8: 4rem;/.test(css),
);
check("spacing scale has 9 steps", /\.mt-8 \{/.test(css) && !/\.mt-9 \{/.test(css));
check(
  "custom theme colors emitted",
  /\.btn-gold \{/.test(css) && /\.bg-navy \{/.test(css) && /\.text-cream-emphasis \{/.test(css),
);
check("no .fade:not(.show) opacity rule (JS-only)", !/\.fade:not\(\.show\)/.test(css));
check(
  "no .dropdown-menu.show dependency for details",
  /details\[open\] > \.dropdown-menu \{/.test(css),
);
check(
  "modal opens via :popover-open / [open] / :target",
  /\.modal:popover-open/.test(css) && /\.modal\[open\]/.test(css) && /\.modal:target/.test(css),
);
check("offcanvas opens via :popover-open", /\.offcanvas:popover-open/.test(css));
check("accordion uses <details>", /\.accordion-item\[open\] > \.accordion-button/.test(css));
check(
  "tabs pair by index",
  /\.tabs:has\(> \.nav > \.nav-item:nth-child\(12\) > \.nav-check:checked\)/.test(css),
);
check(
  "navbar collapse via checkbox",
  /\.navbar:has\(\.navbar-toggler-check:checked\) \.navbar-collapse/.test(css),
);
check("tooltip via attr()", /content: attr\(data-bs-title\);/.test(css));
check(
  "carousel scroll-snap",
  /scroll-snap-type: x mandatory;/.test(css) && /::scroll-button\(left\)/.test(css),
);
check("scrollspy via timeline-scope", /timeline-scope: --rb-spy-1/.test(css));
check(
  "calendar views switch via radios",
  /\.calendar:has\(\.calendar-view-check\[value=agenda\]:checked\) \[data-calendar-view\]:not\(\[data-calendar-view~=agenda\]\)/.test(
    css,
  ),
);
check(
  "calendar filters per theme color",
  /\.calendar:has\(\.calendar-filter-check\[value=gold\]:not\(:checked\)\)/.test(css),
);
check("calendar views are size containers", /container: calendar-timegrid\/inline-size;/.test(css));
check(
  "closed popovers hidden",
  /\.popover\[popover\]:not\(:popover-open\) \{\s*display: none;/.test(css),
);
check(
  "citation inline fallback without popover",
  /@supports not selector\(:popover-open\)/.test(css),
);
check(
  "cited value, conflict row and cited badges",
  /\.cite-value \{/.test(css) &&
    /\.cite-conflict \{/.test(css) &&
    /\.cite-conflict-value \{/.test(css) &&
    /\.cite-badges \{/.test(css),
);
check(
  "conflict value keeps the marker in the inline flow",
  /\.cite-conflict-value \{\s*display: inline;/.test(css) &&
    !/\.cite-conflict-value \{[^}]*flex-wrap:/.test(css) &&
    !/\.cite-conflict-value \{[^}]*inline-flex/.test(css),
);
check(
  "event meta colour is opaque",
  /\.calendar-event-meta \{[^}]*color: var\(--bs-calendar-event-meta-color\)/.test(css) &&
    !/\.calendar-event-meta \{[^}]*opacity:/.test(css),
);
check(
  "narrow month chips are 44px targets",
  /@container calendar-month \(width < 36rem\) \{[\s\S]*?\.calendar-events > \.calendar-event \{\s*height: 2\.75rem;\s*min-height: 2\.75rem;/.test(
    css,
  ),
);
check(
  "agenda time and meta wrap when they contain a citation",
  /\.calendar-agenda-meta:has\(\.cite\),\s*\n\.calendar-agenda-time:has\(\.cite\) \{\s*overflow: visible;\s*white-space: normal;/.test(
    css,
  ),
);
check("native validation :user-invalid", /\.form-control:user-invalid \{/.test(css));
check(
  "separate rule for :user-invalid (no selector-list poisoning)",
  !/\.is-invalid,\s*\n?\s*\.form-control:user-invalid/.test(css),
);
check("@starting-style present", /@starting-style/.test(css));
check(
  "display font on h1-h3 only",
  /\nh1,\s*\.h1,\s*h2,\s*h3,\s*\.h2,\s*\.h3 \{\s*font-family: var\(--bs-font-display\)/.test(css) &&
    !/\nh4,[^{]*\{\s*font-family: var\(--bs-font-display\)/.test(css),
);
check(
  "expanded sheet under 450 kB",
  Buffer.byteLength(css) < 450 * 1024,
  `${(Buffer.byteLength(css) / 1024).toFixed(0)} kB`,
);

console.log("docs");
const site = join(root, "docs/site");
check("docs built", existsSync(join(site, "index.html")));
check(
  "docs copy the self-hosted font files next to the CSS",
  ["big-shoulders-display-700.woff2", "big-shoulders-display-800.woff2", "OFL.txt"].every((name) =>
    existsSync(join(site, "assets/fonts", name)),
  ),
);
const calendarDoc = readFileSync(join(site, "components/calendar.html"), "utf8");
check(
  "calendar documents a link view switcher",
  calendarDoc.includes("?view=agenda") &&
    calendarDoc.includes("/events?view=agenda") &&
    calendarDoc.includes('aria-current="page"') &&
    calendarDoc.includes('id="link-view-switcher"'),
);
const walk = (d) =>
  readdirSync(d).flatMap((n) =>
    statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : [join(d, n)],
  );
const htmlFiles = walk(site).filter((f) => f.endsWith(".html"));
check("at least 60 pages", htmlFiles.length >= 60, `${htmlFiles.length} pages`);

let broken = [];
let scripts = [];
let emptyExamples = [];
for (const f of htmlFiles) {
  const html = readFileSync(f, "utf8");
  if (/<script[\s>]/i.test(html)) scripts.push(relative(site, f));
  const hrefs = [...html.matchAll(/(?:href|src)="([^"#]+)(?:#[^"]*)?"/g)].map((m) => m[1]);
  for (const h of hrefs) {
    if (/^(https?:|mailto:|data:)/.test(h) || h === "#!") continue;
    const target = resolve(dirname(f), h);
    if (!existsSync(target)) broken.push(`${relative(site, f)} → ${h}`);
  }
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  for (const m of html.matchAll(/<a\b[^>]*\shref="#([^"!][^"]*)"/g)) {
    if (!ids.has(m[1])) broken.push(`${relative(site, f)} → #${m[1]}`);
  }
  if (/<div class="docs-example-preview[^"]*">\s*<\/div>/.test(html))
    emptyExamples.push(relative(site, f));
}
check("no <script> tags anywhere", scripts.length === 0, scripts.slice(0, 5).join(", "));
check("no broken internal links or anchors", broken.length === 0, broken.slice(0, 8).join("; "));
check("no empty examples", emptyExamples.length === 0, emptyExamples.join(", "));

const pages = JSON.parse(readFileSync(join(site, "pages.json"), "utf8"));
const required = [
  "getting-started/introduction",
  "getting-started/no-javascript",
  "customize/tokens",
  "customize/color-modes",
  "layout/grid",
  "content/typography",
  "forms/overview",
  "forms/validation",
  "components/accordion",
  "components/alerts",
  "components/badge",
  "components/breadcrumb",
  "components/buttons",
  "components/button-group",
  "components/calendar",
  "components/card",
  "components/citations",
  "components/cited-values",
  "components/carousel",
  "components/close-button",
  "components/collapse",
  "components/dropdowns",
  "components/list-group",
  "components/modal",
  "components/navbar",
  "components/navs-tabs",
  "components/offcanvas",
  "components/pagination",
  "components/placeholders",
  "components/popovers",
  "components/progress",
  "components/scrollspy",
  "components/spinners",
  "components/toasts",
  "components/tooltips",
  "utilities/api",
  "utilities/spacing",
  "utilities/colors",
  "brand/overview",
];
const slugs = new Set(pages.map((p) => p.slug));
const missing = required.filter((s) => !slugs.has(s));
check("required pages present", missing.length === 0, missing.join(", "));

console.log(failures ? `\n${failures} failure(s)` : "\nall checks passed");
process.exit(failures ? 1 : 0);
