# Writing docs pages

Pages live in `docs/src/pages/<section>/<slug>.html`. The build (`npm run build:docs`) wraps each page in
the site layout, builds the sidebar from front matter, and expands the custom blocks below. Output goes to
`docs/site/` (git-ignored). Run `npm run serve` to view at http://localhost:4173/.

## Front matter

An HTML comment at the top of the file:

```html
<!--
title: Modal
description: One sentence, shown under the title.
section: Components
order: 60
-->
```

Sections (in sidebar order): Getting started, Customize, Layout, Content, Forms, Components, Helpers,
Utilities, Brand.

## Blocks

- `<x-toc></x-toc>` — "On this page" list built from every `<h2 id="…">`.
- `<x-example [title="…"] [class="…"] [open-code]>…</x-example>` — renders the markup live, then shows its
  source. `class` is added to the preview box (e.g. `class="d-flex gap-2"`).
- `<x-code lang="html|scss|css|bash">…</x-code>` — source only, escaped for you.
- `<x-callout type="info|warning|danger|success">…</x-callout>` — side note.

## Rules

1. **No `<script>` tags.** The test suite fails the build if one appears.
2. Every `<h2>` needs an `id`. Use kebab-case.
3. Element `id`s inside examples must be unique across the page (prefix them with the page slug).
4. Use relative links: from `components/modal.html` link to `../forms/overview.html`.
5. Interactive components must use the no-JS markup documented in `getting-started/no-javascript.html`.
6. Prose: short sentences, wrestling-flavoured examples are welcome (the brand voice), but the facts stay plain.
7. Lead with how the component works in this theme, then the examples, then a CSS variables section.
