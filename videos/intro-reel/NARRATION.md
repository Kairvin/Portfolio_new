# Narration script — voice-ready

The reel is built to read **with sound off**: the on-screen copy carries the whole
message. This script is the optional upgrade. Adding it needs **no retiming** — each line
is written to fit inside its scene's existing window, with a lead-in so it starts after
the scene's text has landed.

No audio could be produced in the session that built this: HeyGen (`api.heygen.com`) was
unreachable and signed out, and the local engines (Kokoro for voice, MusicGen for music)
were not installed with `pypi.org` blocked. So nothing is wired yet.

## Timing map

| Scene | Window | Speak from | Line |
| ----- | ------ | ---------- | ---- |
| 01 hook | 0–9s | 1.4s | "A visitor forgets a page. They remember a place." |
| 02 identity | 9–18s | 10.0s | "I'm Kairvin, and I build the second kind — interactive websites that make a product feel real before anyone can touch it." |
| 03 capability | 18–27s | 19.2s | "Interactive 3D product pages. Scroll-driven architectural stories. Spatial interfaces and mobile products. Modelled, lit, built and shipped by one person." |
| 04 Sarkar | 27–36s | 28.6s | "Sarkar is a fragrance you can turn in your hands — a product page rebuilt as a moment of discovery." |
| 05 Solstice | 36–48s | 37.8s | "Solstice is a residence you walk through. Your scroll sets the pace, so the place feels real long before you arrive." |
| 06 Maison Rostand | 48–56s | 49.4s | "A restaurant menu with a little theatre, where the food gets the same attention as the room." |
| 07 LabVerse | 56–64s | 57.4s | "LabVerse turns a working laboratory into somewhere you can explore, down to a single instrument." |
| 08 Namarupa | 64–72s | 65.4s | "And Namarupa is a mobile practice app — designed for something people come back to every day." |
| 09 craft | 72–82s | 73.6s | "All of it is built to hold up: compressed to load on a phone, with reduced-motion and screen-reader paths in from the start." |
| 10 close | 82–92s | 83.6s | "So let's make yours the one they remember." |

Total spoken ≈ 72s inside a 92s picture, which leaves the holds intact. Read it unhurried —
the reel's pacing assumes the pauses.

## Adding a voiceover

Render one WAV/MP3 per scene (or one continuous file), drop it in `assets/`, then add an
`<audio>` clip per line to `index.html` — inside the root, alongside the scene mounts:

```html
<audio
  id="vo-01"
  src="assets/vo-01.mp3"
  data-start="1.4"
  data-duration="6"
  data-track-index="20"
></audio>
```

Rules that matter here (see `/hyperframes-core`):

- Every `<audio>` **needs an `id`** — an id-less one is silently dropped and the render is mute.
- Never put `crossorigin` on `<audio>`.
- `data-start` is absolute seconds on the root timeline, so use the "Speak from" column.
- Keep each voice clip on its own `data-track-index`, or two overlapping ones on the same
  index raise a `duplicate_audio_track` warning.

## Adding a music bed

One `<audio>` spanning 0–92s on its own track. If you add **both** a bed and a voiceover,
carve the bed under the voice rather than just lowering it — a flat duck is not a mix:

```bash
node <media-use-skill>/../hyperframes-audio/scripts/carve.mjs --comp index.html
```

Then re-run `npm run check`.
