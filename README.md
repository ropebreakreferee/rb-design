# rb-bootstrap

## Bootstrap SCSS theme for RopeBreakDotNet

- full bootstrap@lts theme based on RopeBreakDotNet design tokens
- removes javascript from default bootstrap. implements bootstraps javascript features in pure css using progressively enhanced features
- includes full documentation for all components and utilities

## Display font

Big Shoulders Display 700 and 800 ship in `fonts/` as woff2, with `@font-face` and `font-display: swap`. The compiled CSS does not load a remote font. The face is under the SIL Open Font License; `fonts/OFL.txt` stays with the files. Only h1–h3, the display classes and `.text-marquee` use it, and not under 20px.
