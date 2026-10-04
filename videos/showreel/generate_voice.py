import asyncio
import edge_tts
import json
import subprocess

SCRIPT_PARTS = [
    {
        "id": "act1_intro",
        "text": "Hi, I'm Kairvin. A web designer and creative developer. I design and build websites that feel different. In a digital world full of generic templates, I craft interactive, high-performance web experiences that captivate your users and elevate your brand."
    },
    {
        "id": "act2_skills",
        "text": "My craft blends creative visual engineering with robust software architecture. From physics-driven canvas simulations, WebGL, and sleek animations on the front end, to high-speed Python, FastAPI, and PostgreSQL systems on the back end, integrated with modern AI workflows."
    },
    {
        "id": "act3_projects",
        "text": "Here's what that looks like in action: My interactive Binary Matrix Gallery transforms code into dynamic particle physics. The MD Document Workspace brings live syntax highlighting and LaTeX math to life. And my data analytics dashboards stream over thirty thousand data points with real-time anomaly smoothing."
    },
    {
        "id": "act4_cta",
        "text": "As a Goldman Sachs India Hackathon Finalist and engineer from NIT Jalandhar, I build production-grade software that scales. Whether you need an unforgettable landing page or a full-stack web application, let's build something exceptional together. Let's work."
    }
]

VOICE = "en-US-AndrewMultilingualNeural"

async def generate():
    full_text = " ".join([p["text"] for p in SCRIPT_PARTS])
    communicate = edge_tts.Communicate(full_text, VOICE, rate="+3%", pitch="+0Hz")
    sub_maker = edge_tts.SubMaker()
    
    with open("narration.mp3", "wb") as f:
        async for chunk in communicate.stream():
            if chunk["type"] == "audio":
                f.write(chunk["data"])
            elif chunk["type"] == "WordBoundary":
                sub_maker.feed(chunk)
                
    with open("narration.vtt", "w", encoding="utf-8") as f:
        f.write(sub_maker.get_srt())
        
    print("Narration generated successfully!")

if __name__ == "__main__":
    asyncio.run(generate())
