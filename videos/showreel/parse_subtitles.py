import re
import json

def parse_time(tc):
    # 00:00:04,314 -> seconds
    m = re.match(r'(\d+):(\d+):(\d+)[,\.](\d+)', tc.strip())
    if not m:
        return 0.0
    h, mins, s, ms = map(int, m.groups())
    return h * 3600 + mins * 60 + s + ms / 1000.0

with open("audio/timeline.json") as f:
    timeline = json.load(f)

acts = timeline["acts"]
all_subs = []

for act in acts:
    offset = act["start"]
    vtt_file = act["vtt_path"]
    with open(vtt_file, "r", encoding="utf-8") as f:
        content = f.read()
    
    # regex for srt/vtt block
    blocks = re.findall(r'(\d+)\s*\n([\d:,.]+)\s*-->\s*([\d:,.]+)\s*\n(.*?)(?=\n\s*\d+\s*\n|\Z)', content, re.DOTALL)
    for b in blocks:
        num, start_tc, end_tc, text = b
        st = parse_time(start_tc) + offset
        et = parse_time(end_tc) + offset
        clean_text = text.replace('\n', ' ').strip()
        all_subs.append({
            "start": round(st, 2),
            "end": round(et, 2),
            "text": clean_text,
            "act": act["id"]
        })

with open("assets/subtitles.json", "w", encoding="utf-8") as f:
    json.dump(all_subs, f, indent=2)

print(f"Generated {len(all_subs)} unified subtitle cues!")
for s in all_subs[:6]:
    print(f"[{s['start']}s -> {s['end']}s]: {s['text']}")
