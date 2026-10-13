# rb-bootstrap

## Bootstrap SCSS theme for RopeBreakDotNet

- full bootstrap@lts theme based on RopeBreakDotNet design tokens
- removes javascript from default bootstrap. implements bootstraps javascript features in pure css using progressively enhanced features
- includes full documentation for all components and utilities

---

`@ropebreak/bootstrap` is a theme for **Bootstrap 5.3** (the current stable line; `bootstrap@lts`
resolves to 5.3.x — Bootstrap 6 is still alpha). It maps every Bootstrap variable to the RopeBreak
design tokens, deletes Bootstrap's JavaScript, re-implements each JS plugin on native HTML plus
progressively enhanced CSS, and ships a documentation site for every component, helper and utility.
The docs site itself contains no `<script>` tag.

## Install

```sh
npm install @ropebreak/bootstrap
```

```html
<meta name="color-scheme" content="light dark" />
<link rel="stylesheet" href="node_modules/@ropebreak/bootstrap/dist/rb-bootstrap.min.css" />
```

Or import the Sass entry and override `$rb-*` palette variables before it:

```scss
$rb-gold-500: #e0b83c;
$rb-enable-google-fonts: false; // self-host Big Shoulders Display
@import "@ropebreak/bootstrap/scss/rb-bootstrap";
```

## Scripts

| Script               | What it does                                                              |
| -------------------- | ------------------------------------------------------------------------- |
| `npm run build`      | Compile `dist/rb-bootstrap{,.min}.css` and build `docs/site/`             |
| `npm run build:css`  | Compile the Sass only                                                     |
| `npm run build:docs` | Build the static docs from `docs/src/pages/**/*.html`                     |
| `npm run watch`      | Rebuild CSS on change                                                     |
| `npm run serve`      | Serve `docs/site/` at http://localhost:4173/                              |
| `npm run lint`       | stylelint over `scss/`                                                    |
| `npm run format`     | Prettier over scss, scripts and docs sources                              |
| `npm test`           | Smoke tests: compiled CSS invariants, docs links, no `<script>`           |
| `npm run e2e`        | Clicks through the no-JS components in local Chrome with page JS disabled |
| `npm run check`      | format:check + lint + build + test + e2e                                  |

## What the theme changes

| Area               | Stock Bootstrap 5.3     | rb-bootstrap                                                                |
| ------------------ | ----------------------- | --------------------------------------------------------------------------- |
| Palette            | Blue / gray             | Navy, gold, cream, red, green from `design/tokens.css`                      |
| Primary            | Blue                    | Title-belt gold: `gold-700` light, `gold-500` dark                          |
| Extra theme colors | —                       | `gold`, `navy`, `cream` (buttons, backgrounds, alerts, tables, borders…)    |
| Spacing scale      | `0–5`, 1 rem at step 3  | `0–8`, 4 px base, 1 rem at step 4 (mirrors `--space-*`)                     |
| Headings           | Body font               | h1–h3 Big Shoulders Display; h4–h6 system sans; display classes uppercase   |
| Radii              | 0.375 rem               | 2 / 6 / 12 px tokens; buttons use the 2 px "bracket" radius                 |
| Color modes        | `data-bs-theme` only    | `data-bs-theme`, automatic `prefers-color-scheme`, and a no-JS radio toggle |
| Z-index            | 1000–1090               | 100 / 200 / 300 token scale with Bootstrap's layers slotted between         |
| Form validation    | `.was-validated` via JS | `:user-invalid` / `:user-valid`, no class needed                            |
| JavaScript         | 11 plugins + Popper     | None                                                                        |
| Options            | —                       | CSS grid on, negative margins on, shadows/gradients off                     |

The original token names (`--color-accent`, `--space-4`, `--radius-md`, `--font-display`, …) still
resolve; they are aliased onto `--bs-*` in `scss/_tokens.scss`, so markup written against
`@ropebreak/design` keeps working inside Bootstrap pages.

## No JavaScript: how each plugin is replaced

Every interactive component has a **baseline** that works with HTML and widely-supported CSS, and
**enhancements** that newer engines pick up through `@supports`. Nothing requires a script.

| Plugin            | Baseline                                                                                       | Enhancement                                                |
| ----------------- | ---------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| Collapse          | `<details class="collapse">`                                                                   | Height animation via `::details-content`                   |
| Accordion         | `<details class="accordion-item" name="group">` (exclusive natively)                           | Same                                                       |
| Dropdown          | `<details class="dropdown">`                                                                   | `popover` menu + anchor positioning, light-dismiss         |
| Navbar collapse   | Checkbox + `:has()`                                                                            | —                                                          |
| Tabs / pills      | Radio inputs, panes paired by index                                                            | —                                                          |
| Modal             | `<dialog class="modal" popover>` + `popovertarget`; `:target` fallback                         | `command="show-modal"`; `@starting-style` fade             |
| Offcanvas         | `popover` + `popovertarget`; `:target` fallback                                                | Slide transition                                           |
| Alert dismiss     | `<dialog open>` + `<form method="dialog">`                                                     | —                                                          |
| Toast             | `popover="manual"` shown by a button                                                           | Fade, CSS auto-hide                                        |
| Tooltip           | `data-bs-title` rendered with `attr()` on hover/focus                                          | Anchor positioning escapes overflow                        |
| Popover           | `popover` element; the invoker is the implicit anchor                                          | Anchor positioning with flip fallbacks                     |
| Carousel          | Scroll-snap track + anchor indicators                                                          | `::scroll-button()`, `::scroll-marker`, view-timeline fade |
| Scrollspy         | Plain anchor nav                                                                               | Scroll-driven animation with `timeline-scope`              |
| Form validation   | `:user-invalid` / `:user-valid`                                                                | —                                                          |
| Color mode toggle | Radio group with `.color-mode-check` read via `:has()` (per page; no storage without a script) | —                                                          |

Full markup and fallback behaviour for each is on the docs page
`getting-started/no-javascript` and on each component page.

## Layout

```
dist/                      compiled CSS (git-ignored; `npm run build:css`)
scss/rb-bootstrap.scss     entry — import order
scss/_palette.scss         $rb-* raw palette, type stacks, motion, shadow tokens
scss/_variables.scss       Bootstrap overrides (light)
scss/_variables-dark.scss  Bootstrap overrides (dark)
scss/_maps.scss            gold / navy / cream theme colors
scss/_mixins.scss          color-mode (auto + data attribute) and validation mixin overrides
scss/_utilities.scss       .font-display, .fw-black, .ls-*, .transition-*, .snap-*
scss/_tokens.scss          --rb-* / --color-* compatibility layer, dark-mode swaps
scss/_brand.scss           .text-gold-ramp, .rule-hard, .frame-bracket, .text-marquee, .fx-scanlines, .stat
scss/components/           the no-JS component layer (one file per former plugin)
docs/src/pages/            documentation sources (see docs/src/README.md)
docs/site/                 built docs (git-ignored; `npm run build:docs`)
scripts/                   build-css, build-docs, serve-docs, test
```

## Browser support

Baseline: engines with `:has()` and the Popover API — Chrome 114, Safari 17, Firefox 125 and later.
Enhancements (anchor positioning, `@starting-style`, `::details-content`, CSS scroll buttons,
scroll-driven animations, invoker commands) are gated with `@supports` and degrade to the baseline.

## Source of truth

Token values come from `../old/packages/design/tokens.css`; brand rationale from
`../old/docs/brand.md`. When a token changes there, update `scss/_palette.scss` and
`scss/_variables*.scss` here, rebuild, and run `npm run check`.
