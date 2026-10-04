---
workflow: general-video
flow: automation
storyboard: no
mode: autonomous
message: "Kairvin builds websites people feel, not skim — so a product sells itself before a word is read"
audience: prospective clients evaluating a freelance interactive developer
canvas: 1920x1080
duration: 92
---

# Storyboard — Kairvin intro reel

Ten scenes, each a sub-composition. Blocks are the dispatch unit; this project built
inline (ten short scenes, below the fan-out threshold).

Shared across every scene, mounted in `index.html`, not per scene: the `#050505` base,
two breathing crimson glows, the seeded grain, and the vignette. Scenes fade their
content in over ~0.5s, hold, and only the reel's last beat fades out — the persistent
background carries the cuts.

Copy is lifted from `src/project-seed.js` / `src/collection.js`; the voice is the user's own.

## Frame 01 — A place, not a page

- status: outline
- src: compositions/hook.html
- start: 0 · duration: 9
- rules: `waterfall-entry` (two-line display cascade), `ambient-glow-bloom` (glow behind the line), `sine-wave-loop` (ambient breath)
- narrativeRole: hook

"A visitor forgets a page." holds, then "They remember a place." lands under it while the
night-street render surfaces at low opacity behind. Outcome language, no craft vocabulary —
the client's own problem stated before any claim about Kairvin.

**Why:** lands the stake in beat one, in the viewer's language, per story-spine rule 1.

## Frame 02 — I build the second kind

- status: outline
- src: compositions/identity.html
- start: 9 · duration: 9
- rules: `waterfall-entry` (name + role), `ambient-glow-bloom`, `sine-wave-loop`
- narrativeRole: value claim

"I'm Kairvin." at display scale, then "I build the second kind." and the supporting line
"Interactive websites that make a product feel real before anyone can touch it."

**Why:** the message lands by beat two — the reverse-iceberg rule. Everything after is evidence.

## Frame 03 — What that means

- status: outline
- src: compositions/capability.html
- start: 18 · duration: 9
- rules: `waterfall-entry` (staggered three-item list), `svg-path-draw` (hairline rule draws in), `sine-wave-loop`
- narrativeRole: capability

Three capabilities, staggered: interactive 3D product pages · scroll-driven architectural
stories · spatial interfaces and mobile products. Footer: "Modelled, lit, built and shipped
by one person."

**Why:** converts the claim into a scope a client can buy, before the proof arrives.

## Frame 04 — Sarkar

- status: outline
- src: compositions/work-sarkar.html
- start: 27 · duration: 9
- rules: `multi-phase-camera` (slow push + micro-drift on the bottle), `waterfall-entry` (copy), `ambient-glow-bloom`
- narrativeRole: evidence

The reconstructed bottle, lit against black. "A fragrance, felt through a screen." with the
lead "Turning a product page into a moment of discovery." Marked an independent concept.

**Why:** first proof, and the clearest commercial parallel — a product page that sells.

## Frame 05 — Solstice

- status: outline
- src: compositions/work-solstice.html
- start: 36 · duration: 12
- rules: `theme-crossfade-morph` (stacked layers, opacity-only crossfade through ten frames), `multi-phase-camera` (continuous slow scale), `waterfall-entry` (copy)
- narrativeRole: evidence · hero beat

Ten frames of the rendered villa walkthrough crossfade from poolside to interior while the
frame slowly scales. "A space you can step into." / "Helping a place feel real before you
arrive."

**Why:** the reel's one real camera move, and the longest beat — motion is the argument here,
so it gets the time. Earns the 12s by being the only moving footage.

## Frame 06 — Maison Rostand

- status: outline
- src: compositions/work-rouge.html
- start: 48 · duration: 8
- rules: `multi-phase-camera` (push across the spread), `waterfall-entry` (copy)
- narrativeRole: evidence

The illustrated menu spread. "A menu with a little theatre." / "Making the menu part of the
experience."

**Why:** proves range into hospitality and 2D art direction, not only 3D.

## Frame 07 — LabVerse

- status: outline
- src: compositions/work-labverse.html
- start: 56 · duration: 8
- rules: `multi-phase-camera` (push on the instrument), `waterfall-entry` (copy), `ambient-glow-bloom`
- narrativeRole: evidence

The stereo microscope, an actual equipment asset. "Look closer. Go deeper." / "Making a
complex space easier to explore."

**Why:** proves the hardest technical case — a navigable spatial interface.

## Frame 08 — Namarupa

- status: outline
- src: compositions/work-namarupa.html
- start: 64 · duration: 8
- rules: `waterfall-entry` (three screens arrive staggered), `sine-wave-loop` (idle float)
- narrativeRole: evidence

Three app screens staggered in depth. "Make room for ritual." / "Designing for something
people return to."

**Why:** closes the range — product design on mobile, not only the web.

## Frame 09 — Built to hold up

- status: outline
- src: compositions/craft.html
- start: 72 · duration: 10
- rules: `waterfall-entry` (three claims), `svg-path-draw` (rule), `sine-wave-loop`
- narrativeRole: credibility

Three honest, specific claims, each true of the shipped portfolio: compressed scenes that
load on a phone · reduced-motion and screen-reader paths built in · one person, from Blender
to shipped.

**Why:** answers the risk question a client asks after being impressed — can this ship, and
will it hold. No metrics, because none are real.

## Frame 10 — The one they remember

- status: outline
- src: compositions/close.html
- start: 82 · duration: 10
- rules: `waterfall-entry` (CTA line), `ambient-glow-bloom` (crimson bloom to close), `spring-pop-entrance` (the contact rule)
- narrativeRole: call to action

"Let's make yours the one they remember." Name, role, and the contact line — driven by the
`contact` variable on `index.html`, **a placeholder until it is set**. Fades out over the
final 0.6s, the only fade-out in the reel.

**Why:** one ask, stated once, with the hook's own word closing the loop.
