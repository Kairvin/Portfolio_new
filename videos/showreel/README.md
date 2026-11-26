# Kairvin — client showreel

A 78-second, 1920×1080 / 60fps narrated showreel: introduction, tech arsenal,
flagship projects, credibility and call to action. This is the client-facing
piece — it carries the real contact details, the Goldman Sachs India Hackathon
2026 finalist line, and NIT Jalandhar.

## Where it came from

It was built in `~/.gemini/antigravity/scratch/kairvin-portfolio-video` and
rescued into this repo on 2026-10-05, because Antigravity scratch directories are
cleaned up and the only copy of a finished 78s reel was sitting in one.

Copied as-is minus `.venv/`, `.thumbnails/` and `.waveform-cache/`. The source
diff against the original is exactly one change: the audio swap below.

## The sendable file

```
renders/Kairvin_Showreel_audio-fixed.mp4
```

78.000s · 1920×1080 · 60fps · H.264 + AAC 190k · 23 MB · faststart.
**This is the one to send.** The two older files next to it have the original,
too-quiet audio.

## What was fixed

**The audio was ~10 dB too quiet.** The mix measured **−26.0 LUFS / −8.6 dBTP**
against a web target of −14 to −16 LUFS; a client would have had to raise their
volume a lot to hear the narration. It is now **−15.6 LUFS / −1.5 dBTP**. Full
measurements, the two-pass method and how to regenerate are in `AUDIO.md`.

`index.html` now points at `audio/master_audio_normalized.wav`, so the next
render is correct too. The corrected audio was remuxed into the existing picture
with the **video stream copied, not re-encoded** — no generational loss.

## What is NOT done

- **The picture was never re-rendered.** The MP4's video dates from the original
  14:19 render; `index.html` was edited at 15:05 afterwards. Whatever changed in
  that window is not on screen. Re-render to pick it up.
- Rendering needs Chrome, which could not run in the session that did this work,
  so the picture could not be regenerated or visually checked beyond extracting
  frames from the existing MP4.

To bring the picture current:

```bash
cd videos/showreel && npm run check && npm run render
```

`bin/ffmpeg` and `bin/ffprobe` are vendored here, so FFmpeg does not need to be
installed separately — but `npm run render` will want Chrome.

## Worth looking at

Observations from sampling the render, offered as findings rather than changes —
each needs a re-render to act on, and none could be verified here:

- **Pacing.** The four scenes run ~17–22s each and hold nearly static. Frames at
  20s and 33s are near-identical, as are 46s and 59s, and 68s and 77s. For a
  conversion piece this reads closer to a slideshow than a reel; the obvious fix
  is more motion inside each act, or tightening to ~60s.
- **The music bed is inaudible.** `music_bed.wav` is **−42.5 LUFS**, about 23 dB
  below the voice — it contributes nothing to the master. Either lift it by
  roughly 15 dB or drop it and save the mixing step.
- **`mix_audio.py` does not normalize**, which is what caused the quiet master.
  Worth fixing at the source if narration gets regenerated.
- **The installed registry blocks are not mounted.** `compositions/` holds a
  dozen blocks (`carousel-*`, `hw-*`, `lt-*`, `ai-chat-reveal`,
  `camera-dolly-zoom`, …) that no `data-composition-src` references — the whole
  reel is the single 563-line `index.html`. They are dead weight unless used;
  they are also the easiest available answer to the pacing note above.
- **`narration.vtt` is 0 bytes.** The on-screen subtitles come from
  `assets/subtitles.json`, so the empty VTT appears to be a dead file.

## Relationship to `videos/intro-reel`

`videos/intro-reel` is a separate 92s piece built from this repo's own portfolio
projects (Sarkar, Solstice, Maison Rostand, LabVerse, Namarupa) in the portfolio's
crimson/near-black art direction. Different pitch, different content, not a draft
of this one. It has never been rendered.
