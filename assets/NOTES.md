# RopeBreak.net logo v2 + social set: notes for review

Not committed, pushed, or posted anywhere. Source: the four SVGs published at design.ropebreak.net/assets/
(the rb-design docs/src/assets set). Colours are unchanged; nothing is recoloured.

## Diagnosis of the originals
1. Text is live `<text>` in Big Shoulders Display. Anywhere the webfont isn't loaded (OG scrapers, email,
   design tools, some image converters), it falls back to system sans and changes shape. logos.html admits this.
2. `.NET` in the square mark is 22 u in a 200 u mark. It's only 40 u wide inside a 172 u apron, and its cap height
   is 17.6 u, or 8.8% of the mark. That's about 8 px at 96 px, and it turns to mush at 64 px and below.
3. `.NET` sits about 0.8 u high in both aprons (4.4 u above, 6 u below in the square mark).
4. Letter-spacing (`.NET` 0.12em, ROPEBREAK 0.04em) also adds a trailing space after the last letter, so browsers
   centre the word about 1.3 to 1.4 u left of true centre.
5. The compact crops are off-centre vertically. rb-mark-compact has 12 u above the art and 3 u below it, and
   banner-compact has 12.4 u above and 5 u below, so the ropes nearly touch the bottom edge.
6. At 16 to 32 px, the 5 u ropes come out at 0.4 to 0.8 px, so they render as a grey-red smear. RB is about 9 px
   tall at 16 px, and the R and B run together.

## Changes (v2)
- All text is outlined to paths from Big Shoulders Display (static 800 and 900 instances). It renders the same everywhere.
- Words are centred on their actual ink box, with no trailing letter-spacing.
- Square mark: `.NET` goes from 22 u at weight 800 and 0.12em to 26.25 u at weight 900 and 0.16em. The cap is
  21 u instead of 17.6 (+19%), and it's centred in the apron. The apron is 30 u instead of 28, at y=160. The whole
  lockup moved up 1 u, so the margins are 11 u on top and 10 u at the bottom, where they were 12 and 10 with the
  apron crowding the bottom. Rope weight (5 u) and rope gaps (11 u) are unchanged.
- Banner: `.NET` goes from 22 u at weight 800 to 30 u at weight 900 and 0.16em. The cap is 24 u instead of 17.6
  (+36%), and it's centred. The apron is 34 u instead of 32, at y=131. ROPEBREAK is the same size, now ink-centred.
- Compact crops: same artwork and same scale. Only the viewBox moved, to `0 4 200 160` and `0 4 540 130`, so the
  art is optically centred. Integer offsets keep pixel snapping.
- New rb-mark-small.svg (plus a navy -tile version) for 32 px and under. It's drawn on a 32-unit grid where every
  edge lands on an even unit, so it snaps to whole pixels at 16 and 32 px (and 48 px). RB is enlarged to fill the
  tile and tracked out 0.0375em so the R and B stay apart at 16 px. The three ropes are 2 u with 2 u gaps. There's
  no apron, because nothing can make `.NET` readable at that size.
- Contrast is unchanged and checked: navy on the apron is 5.9:1.

Recommended size ladder: rb-mark-small up to 32 px, rb-mark-compact from 33 to 64 px, rb-mark from 96 px up. For the
banner, use compact below 250 px wide and the full banner at 250 px and up.

## Social set (navy, the mark's own gold ramp is the only ramp on each asset)
Copy comes only from the live site and the X bio: the hero line, the three pillar titles, and "coming soon". There are
no events, dates, wrestlers, promotions, or stats. Body type is Inter, outlined, standing in for the theme's system sans.

## Update 2: owner rules and the arena look
- Owner rule: never drop the apron. Show .NET on it wherever it can be read.
  - rb-mark-small16.svg is a hand-hinted 16 px pixel mark: RB, three ropes, and a plain gold apron.
  - rb-mark-small.svg is a 32-grid mark for 24-32 px favicons: RB, ropes, and a plain apron.
- Optical small-size marks, option C (recommended):
  - rb-mark-sm.svg: the apron is 65 u tall (v2: 30 u), .NET cap is 38 u at weight 900 and +0.14em, ropes are 4 u.
    .NET reads from about 32-40 px up.
  - ropebreak-banner-sm.svg: the version for banners 250 px wide or less.
  - Options A and B are kept in logo/optical/ for comparison.
- Size ladder (square mark):
  - small16 at 16 px
  - small (plain apron) at 24-32 px, for favicons
  - sm with .NET at 32/40-96 px, for avatars and UI
  - v2 at 128 px and up, and for app icons
- favicon.ico layers: 16 px uses small16, 32 px uses small, and 48 px uses sm with .NET.
- X profile A is now rb-mark-sm. The old compact-crop option A was dropped because it had no apron.
- Arena header (src/arena.py):
  - The jumbotron (589,90)-(912,264) is refilled with an emissive navy panel: a slight centre lift and a 3 px LED grid.
  - ropebreak-banner-sm sits on the panel at 288 px content width (.NET cap is about 26 px, or 10 px on a 600 px
    mobile header).
  - Glow spills only outside the panel, with a 0.2 bloom from the logo.
  - Two partial promotion-like marks on the upper-deck LED ribbons (far left and far right edges) were cloned out
    with the next LED panel along the ribbon's slope.
  - The nearest crowd rows on the left and right get a light depth-of-field blur, so front-row faces aren't crisp
    or identifiable.
