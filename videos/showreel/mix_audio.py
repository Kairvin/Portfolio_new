import subprocess
import json
import os

FFMPEG = "/Users/kairvinkukkar/.gemini/antigravity/scratch/glass-motion-ui/bin/ffmpeg"
MUSIC_SRC = "/Users/kairvinkukkar/Desktop/yt_shorts/2026-10-04_orbit-explained/stems/music.wav"

with open("audio/timeline.json") as f:
    timeline = json.load(f)

acts = timeline["acts"]
total_dur = timeline["total_duration"]

# 1. Combine voice tracks using adelay and amix
inputs = []
delays = []
filter_parts = []

for i, act in enumerate(acts):
    inputs.extend(["-i", act["audio_wav"]])
    delay_ms = int(act["start"] * 1000)
    filter_parts.append(f"[{i}:a]adelay={delay_ms}|{delay_ms}[v{i}];")

mix_inputs = "".join([f"[v{i}]" for i in range(len(acts))])
filter_complex = "".join(filter_parts) + f"{mix_inputs}amix=inputs={len(acts)}:dropout_transition=0,volume=2.0[voice_out]"

voice_mix_cmd = [
    FFMPEG, "-y",
    *inputs,
    "-filter_complex", filter_complex,
    "-map", "[voice_out]",
    "-ar", "48000", "-ac", "2",
    "audio/voice_master.wav"
]
subprocess.run(voice_mix_cmd, check=True)
print("Created audio/voice_master.wav")

# 2. Prepare background music (loop to total_dur + 1s, duck volume to 0.12, fade in 1s, fade out 2s)
music_cmd = [
    FFMPEG, "-y",
    "-stream_loop", "-1",
    "-i", MUSIC_SRC,
    "-t", str(total_dur + 1.0),
    "-filter_complex", f"volume=0.12,afade=t=in:st=0:d=1.5,afade=t=out:st={total_dur - 1.5}:d=2.5",
    "-ar", "48000", "-ac", "2",
    "audio/music_bed.wav"
]
subprocess.run(music_cmd, check=True)
print("Created audio/music_bed.wav")

# 3. Master mix voice + music
master_cmd = [
    FFMPEG, "-y",
    "-i", "audio/voice_master.wav",
    "-i", "audio/music_bed.wav",
    "-filter_complex", "amix=inputs=2:duration=first:dropout_transition=0",
    "-ar", "48000", "-ac", "2",
    "audio/master_audio.wav"
]
subprocess.run(master_cmd, check=True)
print("Master soundtrack generated successfully at audio/master_audio.wav")
