# Design truth — Kairvin intro reel

Derived from the portfolio's own `ART_DIRECTION.md` and `src/style.css`. That file is
brand truth; this one restates it for a 1920×1080 timeline. Do not invent new colour.

## Concept angle

The portfolio's own two temperatures become the sales argument: a browser you forget is
the cold night street, the work you remember is the warm lit room. The reel keeps the
street's chill for the setup and lets crimson arrive only where the work does.

## Palette

Exactly the site's tokens — no additions.

| Token      | Value     | Use                                                      |
| ---------- | --------- | -------------------------------------------------------- |
| `--bg`     | `#050505` | every scene background, unchanged throughout             |
| `--ink`    | `#f4f0ed` | display type, primary text                               |
| `--muted`  | `#b7adb0` | kickers, project `kind`, supporting lines                |
| `--red`    | `#8a1024` | deep glow and rules **only** — never text (see below)    |
| `--bright` | `#cf3551` | the one warm accent — project names, numerals, the close |
| `--line`   | `#38222a` | hairline rules and borders **only** — never text         |
| `--furn`   | `#8b7d82` | derived: recessive furniture text (scene index, notes)   |

One accent hue (crimson). Crimson is rationed: it marks the work and the close, never
the setup. Background is identical in all ten scenes so cuts read as cuts, not jumps.

### Contrast — why two tokens are rules-only

`hyperframes check`'s WCAG pass could not run in the environment that built this (Chrome
is unavailable), so the ratios were computed directly against `#050505`:

| Tone                | Ratio    | As text                                     |
| ------------------- | -------- | ------------------------------------------- |
| `#38222a` (`--line`) | 1.39:1  | fails badly — borders and rules only        |
| `#8a1024` (`--red`)  | 2.12:1  | fails even as large text — glow/rules only  |
| `#cf3551`            | 4.16:1  | passes at ≥24px (large text, needs 3:1)     |
| `#8b7d82` (`--furn`) | 5.20:1  | passes as normal text (needs 4.5:1)         |
| `#b7adb0`            | 9.33:1  | passes everywhere                           |
| `#f4f0ed`            | 17.99:1 | passes everywhere                           |

So: `--bright` is only ever used at 24px or larger; anything smaller uses `--furn` or
`--muted`. Text over photographic frames (Solstice, the hook plate, the craft wash) is
scrimmed hard enough that the worst-case blown-out pixel still clears its threshold —
Solstice's right-hand text edge measures 5.47:1 against a fully blown interior.

**Re-run `npm run check` once Chrome is available** and trust its contrast pass over this
table; these are hand calculations, not a substitute for the audit.


## Type

Both faces ship locally in `assets/` — no render-time font fetch.

- Display: `Instrument, Georgia, serif` — weight 400, `line-height: 1`, `letter-spacing: -0.035em`. Headlines 112–168px.
- Body: `Manrope, Arial, sans-serif` — 300/400 for lines, 500 for kickers. Body 30–40px, kickers 22–24px with `0.18em` tracking, uppercase.

Verified glyph coverage: full ASCII, Latin-1, en/em dash, curly quotes, bullet,
ellipsis. **No arrow glyphs** — `→` (U+2192) is absent from both faces. Never use one;
use a drawn rule or the word instead.

No `<br>` in body text — wrap with `max-width`. Display titles may break per word.

## Frame furniture (edge anchors, persistent)

- Top-left: small-caps kicker naming the beat.
- Bottom-left: `Kairvin` wordmark, muted, constant after the hook.
- Bottom-right: scene index (`04 / 10`) in `--line`, the portfolio's instrument-panel habit.
- A hairline `--line` rule inset 96px on the side the content leads from.

## Safe area

Content inside a 140px margin. Nothing load-bearing in the outer 96px.

## Background layer (persistent, above the base, below content)

Four decoratives sharing one slow breath, per house style:

1. Crimson radial glow, `--red` at 10–16%, breathing scale over ~14s.
2. Second cooler glow offset to the opposite corner, 6%.
3. Film grain — hand-authored (the registry's `grain-overlay` could not be installed; see BRIEF notes). Seeded `feTurbulence`, deterministic, `z-index` above scenes.
4. Cinematic vignette — radial, hand-authored, above grain.

Grain and vignette sit on top of everything as one overlay clip spanning the full 92s,
layered by CSS `z-index` (track index does not layer).

## Motion

Ease vocabulary approximates the site's `cubic-bezier(.23,1,.32,1)` with GSAP's
`power4.out` for arrivals and `power2.inOut` for ambient drift. Entrances 0.5–0.8s,
overlapping. One orchestrated arrival per scene, then stillness — motion is spent in one
place, as the art direction requires.

Reduced-motion is not a render concern; the video is a fixed artefact.

## What the reel must not claim

The portfolio states it presents independent projects "without invented client
commissions, launches or performance metrics." The reel inherits that: no client logos,
no testimonials, no invented numbers, no "trusted by". Every project is an independent
concept and the copy says so where it matters. The work is the only proof offered.
