# Kairvin — intro reel

A 92-second, 1920×1080 capability reel to send a prospective client: who you are, what
you build, what the work looks like, and one ask. Built to read **with sound off**,
because an emailed or DM'd video is first watched muted.

- `BRIEF.md` — why this exists, what it may and may not claim
- `frame.md` — design truth (palette, type, contrast decisions)
- `STORYBOARD.md` — the ten beats and the motion cited for each
- `NARRATION.md` — optional voiceover script, pre-timed to the existing cuts
- `index.html` — host: shared background, grain, vignette, ten scene mounts
- `compositions/` — one file per scene

## Do this first

**1. Set the contact line.** `src/profile.ts` has no email, so the close currently reads
`YOUR EMAIL HERE`. Edit the marked line in `compositions/close.html`:

```bash
grep -n "YOUR EMAIL HERE" compositions/close.html
```

**2. Install FFmpeg** — required to encode, and absent on this machine:

```bash
brew install ffmpeg
```

**3. Verify.** The session that built this could not run Chrome, so lint passed but the
runtime, layout, motion and contrast audits never executed. Run them:

```bash
npm run check
```

**4. Preview, then render.**

```bash
npx hyperframes preview --background
```

```bash
npm run render
```

## What was verified, and what was not

| Checked                                   | Result                                     |
| ----------------------------------------- | ------------------------------------------ |
| `hyperframes lint` (11 files)             | 0 errors, 0 warnings                       |
| `hyperframes timeline` — clip windows     | all 10 scenes + 17 images span correctly   |
| Font glyph coverage (woff2 cmap parsed)   | full ASCII + Latin-1 + typographic marks   |
| WCAG contrast                             | computed by hand; see `frame.md`           |
| Runtime / layout / motion / contrast audit | **never ran** — Chrome unavailable        |
| Rendered MP4                              | **never produced** — no FFmpeg             |

So: the composition is structurally sound and its timing is confirmed, but nothing here
has been *seen*. Expect to adjust type sizes after the first `check`.

## Known soft spots

Worth a look on first preview, since they could not be measured:

- **Long display lines.** Several headlines use `white-space: nowrap` at 124–168px. Widths
  were estimated from Instrument's metrics, not measured. If one clips at the frame edge,
  drop its `font-size` by 8–12px — the nowrap is deliberate (the line should not break).
- **Namarupa's copy column** is the tightest at 650px; "Make room for ritual." is
  estimated at ~632px on one line. If it wraps, reduce that `.phrase` to 76px.
- **Solstice crossfade cadence** is 10 frames at 1.18s apart. If the dissolves feel slow,
  lower `STEP` in `work-solstice.html`; the loop derives every frame's timing from it.

## Changing the length

Scene windows live in one place — the ten mounts in `index.html`. Each scene's internal
timeline is authored against its own slot length, so if you retime a mount, also check
that scene's longest tween still fits (`BRIEF.md` notes the one that was already tightened
for this reason). Then update the root `data-duration`, which must equal the last mount's
end — the render length is read from it at compile time and cannot be changed by a script.
