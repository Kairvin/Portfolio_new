---
workflow: general-video
flow: automation
storyboard: no
message: "Kairvin builds websites people feel, not skim — so a product sells itself before a word is read"
destination: email-and-portfolio
aspect: 1920x1080
language: en
length: 92s
angle: capability-reel
audience: prospective clients evaluating a freelance interactive developer
narration: no
---

## Intent

A cold-outreach and follow-up reel Kairvin can send a prospective client so they learn
who he is, what he builds, and what the work looks like — enough to turn a lead into a
paying engagement. It opens on the problem the client already feels (a page nobody
remembers), names the value by the second beat, then spends the middle on evidence: five
real projects in his own words. It closes on a single ask.

Tone follows the portfolio: restrained, cinematic, confident without hype. Two
temperatures — the cold street of a forgettable browser against the warm lit room of
work worth remembering.

Built to read with **sound off**, because an emailed or DM'd video is first watched
muted. The on-screen copy carries the entire message; audio is an upgrade, not a crutch.

## Assets

- `assets/display.woff2` — Instrument, the site's display face; all headlines.
- `assets/sans.woff2` — Manrope, the site's body face; kickers and body lines.
- `assets/street-overview.webp` — the Blender night street; the hook's "place you remember".
- `assets/bottle.webp` — Sarkar's reconstructed bottle; the Sarkar beat.
- `assets/villa/{00,05,11,17,23,28,34,39,44,49}.jpg` — ten frames selected from the
  50-frame Solstice walkthrough, crossfaded as the reel's one real camera move.
- `assets/menu-spread.webp` — the Maison Rostand menu spread.
- `assets/stereo-microscope.webp` — LabVerse's actual equipment asset.
- `assets/app-{1,2,3}.webp` — Namarupa's supplied app screens, staggered as a reel.
- `assets/solstice-exterior.webp` — held for the craft beat's background wash.

All copy is lifted from `src/project-seed.js` and `src/collection.js` so the voice is the
user's own, per the story-spine rule that visuals and language trace back to the source.

## Customizations

- Film grain and vignette hand-authored. The registry has `grain-overlay` and `vignette`,
  but `hyperframes add` could not reach `raw.githubusercontent.com` in this environment,
  so both are written locally to the same intent.
- Solstice's ten walkthrough frames crossfade over 12s rather than playing at frame rate.
  Fifty frames played straight is 1.7s at 30fps — too fast to read as architecture, and
  frame-length clips risk fps misalignment. Crossfading reads as a deliberate, premium
  camera move and is robust to any render fps.
- Scene index furniture (`04 / 10`) borrows the Exhibit's instrument-panel habit.

## Notes

- **The close's contact line is a placeholder.** `src/profile.ts` has `email: ''`, so
  there is no address to use. It reads `YOUR EMAIL HERE` in
  `compositions/close.html` (marked with a comment block) and must be set before the reel
  is sent to anyone. Kept as plain text rather than a composition variable deliberately:
  the variable path could not be runtime-tested in this environment, and a one-line text
  edit cannot silently fail.
- No fabricated proof. The portfolio states it presents independent projects "without
  invented client commissions, launches or performance metrics", so the reel carries no
  client logos, testimonials, metrics, or "trusted by" claims. Two project beats say
  "independent concept" on screen to stay honest about provenance.
- No arrow glyphs anywhere: `→` (U+2192) is missing from both local faces.
- Audio is deliberately absent. HeyGen (`api.heygen.com`) is unreachable and not signed
  in, and local Kokoro/MusicGen are not installed with `pypi.org` blocked, so no voice or
  bed could be produced. `NARRATION.md` holds a per-scene script with exact in/out times
  so a voiceover or music bed drops in without retiming.
