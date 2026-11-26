# Audio — what was wrong and what was done

## The problem

The mix shipped ~10 dB under target. Measured on `audio/master_audio.wav`:

| Measure            | Original  | Web target     |
| ------------------ | --------- | -------------- |
| Integrated         | **−26.0 LUFS** | −14 to −16 LUFS |
| True peak          | −8.6 dBTP | −1 to −2 dBTP   |
| Loudness range     | 12.5 LU   | —               |

A client opening this in a browser would have had to raise their volume
substantially to hear the narration — on a laptop at normal volume it reads as
almost silent. For a video whose whole job is to convert a lead, that is a
defect, not a taste call.

Two further findings from measuring the stems:

- `voice_master.wav` is **−19.8 LUFS** on its own — so the mix stage *attenuated*
  the voice by roughly 6 dB on the way to the master. That is where most of the
  10 dB went.
- `music_bed.wav` is **−42.5 LUFS**, about 23 dB below the voice. It is
  effectively inaudible in the master. If the bed is meant to be heard, it needs
  roughly +15 dB before it registers at all — currently it contributes nothing.

## The fix

Two-pass EBU R128 normalization to the web standard, with true-peak limiting:

```bash
# pass 1 — measure
./bin/ffmpeg -i audio/master_audio.wav \
  -af "aresample=48000,loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json" -f null -

# pass 2 — apply the measured values
./bin/ffmpeg -y -i audio/master_audio.wav \
  -af "aresample=48000,loudnorm=I=-16:TP=-1.5:LRA=11:measured_I=-26.03:measured_TP=-8.60:measured_LRA=12.50:measured_thresh=-37.22:offset=-2.12" \
  -c:a pcm_s16le -ar 48000 -ac 2 audio/master_audio_normalized.wav
```

Result, verified: **−15.6 LUFS, −1.5 dBTP, LRA 7.3 LU**, duration exactly
78.000s so it still matches the composition. `index.html` now points at
`master_audio_normalized.wav`.

Normalization ran in `dynamic` mode because a flat +10 dB gain would have pushed
peaks to +1.4 dBTP and clipped. That is why LRA tightened from 12.5 to 7.3 — for
narration this is desirable, since it keeps level consistent between the loud and
quiet lines.

## The audio-fixed deliverable

The picture could not be re-rendered (see `README.md`), so the corrected audio was
remuxed into the existing H.264 stream — **video copied, not re-encoded**, so there
is zero generational loss:

```bash
./bin/ffmpeg -y \
  -i renders/Kairvin_Kukkar_Developer_Showreel.mp4 \
  -i audio/master_audio_normalized.wav \
  -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 192k -ar 48000 -ac 2 \
  -movflags +faststart -shortest \
  renders/Kairvin_Showreel_audio-fixed.mp4
```

`+faststart` moves the moov atom to the front so it begins playing before it has
fully downloaded — worth having when the link is opened from an email.

## Regenerating narration from scratch

The pipeline uses `edge-tts` (open source, Microsoft Edge voices) in `.venv`:

```bash
python3 -m venv .venv && ./.venv/bin/pip install edge-tts
```

Then `generate_voice.py` (text to per-act MP3), `build_audio.py` (acts to
`voice_master.wav`), `mix_audio.py` (voice + bed to `master_audio.wav`). Re-run
the two loudnorm passes above afterwards — **`mix_audio.py` does not normalize**,
which is the root cause of the original problem. Worth fixing there if you
regenerate often.
