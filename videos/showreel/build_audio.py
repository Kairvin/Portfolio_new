import asyncio
import edge_tts
import json
import subprocess
import os

ACTS = [
    {
        "id": "act1_intro",
        "title": "Introduction & Identity",
        "text": "Hi, I'm Kairvin — a web designer and creative developer. I design and build websites that feel different. In a digital world crowded with generic templates, I craft interactive, high-performance web experiences that captivate your users and elevate your brand."
    },
    {
        "id": "act2_skills",
        "title": "Skills & Tech Arsenal",
        "text": "My craft blends creative visual engineering with robust software architecture. On the front end: physics-driven canvas simulations, WebGL, and sleek GSAP animations. On the back end: high-speed Python, FastAPI, and PostgreSQL systems — all supercharged with modern AI agent workflows."
    },
    {
        "id": "act3_projects",
        "title": "Flagship Projects",
        "text": "Here's what that looks like in action: My interactive Binary Matrix Gallery transforms code into dynamic particle physics. The MD Document Workspace brings live Markdown, syntax highlighting, and LaTeX math to life. And my data analytics dashboards stream over thirty thousand data points with predictive anomaly smoothing."
    },
    {
        "id": "act4_cta",
        "title": "Credibility & Call to Action",
        "text": "As a Goldman Sachs India Hackathon Finalist and engineer from NIT Jalandhar, I build production-grade software that scales. Whether you need a high-converting landing page or a full-stack web application, let's build something exceptional together. Let's work."
    }
]

VOICE = "en-US-AndrewMultilingualNeural"

async def generate_act(act):
    audio_path = f"audio/{act['id']}.mp3"
    vtt_path = f"audio/{act['id']}.vtt"
    wav_path = f"audio/{act['id']}.wav"
    
    cmd = [
        ".venv/bin/edge-tts",
        "--voice", VOICE,
        "--rate", "+4%",
        "--text", act["text"],
        "--write-media", audio_path,
        "--write-subtitles", vtt_path
    ]
    subprocess.run(cmd, check=True)
    
    # Convert to standard 48kHz WAV
    subprocess.run([
        "/Users/kairvinkukkar/.gemini/antigravity/scratch/glass-motion-ui/bin/ffmpeg",
        "-y", "-i", audio_path,
        "-ar", "48000", "-ac", "2",
        wav_path
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    
    # Probe duration
    probe = subprocess.run([
        "/Users/kairvinkukkar/.gemini/antigravity/scratch/glass-motion-ui/bin/ffprobe",
        "-v", "error", "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1", wav_path
    ], capture_output=True, text=True, check=True)
    duration = float(probe.stdout.strip())
    
    return {
        "id": act["id"],
        "title": act["title"],
        "text": act["text"],
        "audio_wav": wav_path,
        "vtt_path": vtt_path,
        "duration": duration
    }

async def main():
    os.makedirs("audio", exist_ok=True)
    results = []
    total_dur = 0.0
    for act in ACTS:
        res = await generate_act(act)
        res["start"] = round(total_dur, 2)
        total_dur += res["duration"] + 0.8  # 800ms natural breathing pause between scenes
        res["end"] = round(res["start"] + res["duration"], 2)
        results.append(res)
        print(f"[{res['id']}] {res['duration']:.2f}s (Timeline: {res['start']:.2f}s -> {res['end']:.2f}s)")
        
    summary = {
        "total_duration": round(total_dur, 2),
        "acts": results
    }
    with open("audio/timeline.json", "w") as f:
        json.dump(summary, f, indent=2)
    print(f"\nTotal video duration: {summary['total_duration']}s")

if __name__ == "__main__":
    asyncio.run(main())
