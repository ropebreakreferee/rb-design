# rb-bootstrap

## Bootstrap SCSS theme for RopeBreakDotNet

- full bootstrap@lts theme based on RopeBreakDotNet design tokens
- removes javascript from default bootstrap. implements bootstraps javascript features in pure css using progressively enhanced features
- includes full documentation for all components and utilities

## Display font

Big Shoulders Display 700 and 800 ship in `fonts/` as woff2, with `@font-face` and `font-display: swap`. The compiled CSS does not load a remote font. The face is under the SIL Open Font License; `fonts/OFL.txt` stays with the files. Only h1–h3, the display classes and `.text-marquee` use it, and not under 20px.

## Git LFS

This repo is the home for RopeBreak.net design assets, rasters included (`assets/logo/png/`, `assets/icons/`, `assets/social/`). SVG stays normal Git text. PNG, JPEG, GIF, WebP, ICO, MP4, MOV, PSD, and ZIP files are Git LFS. See `.gitattributes`.

The v3 logo outputs are generated. Rebuild with `python3 scripts/build-logos.py` and verify with `python3 scripts/build-logos.py --check`. That needs Pillow, numpy, and `rsvg-convert`.

Contributors need Git LFS once per machine:

```bash
git lfs install
```

The docs favicon already in Git (`docs/src/assets/favicon.png`) stays an ordinary blob. New binaries go through LFS. Do not rewrite history to migrate the old file.
