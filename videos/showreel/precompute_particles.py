import json

with open("assets/matrix_data.json") as f:
    T = json.load(f)

# Deterministic LCG random generator matching site
seed = 73
def rand():
    global seed
    seed = (seed * 1664525 + 1013904223) & 0xFFFFFFFF
    return seed / 4294967296.0

particles = []
# Step 1 for full density
for s in range(len(T)):
    row = T[s]
    for c in range(len(row)):
        char = row[c]
        if char == ".":
            continue
        val = int(char, 16)
        tx = round(24 + c * 8.5, 1)
        ty = round(48 + s * 9.5, 1)
        # initial falling origin
        ox = round(tx + (rand() - 0.5) * 40, 1)
        digit = "1" if rand() > 0.5 else "0"
        tone = min(255, 28 + val * 15)
        # delay: top to bottom fall
        delay = round((1 - s / 65.0) * 2.8 + rand() * 0.4 + abs(c - 33) * 0.007, 3)
        dur = round(1.2 + rand() * 0.5, 3)
        
        particles.append({
            "d": digit,
            "tx": tx,
            "ty": ty,
            "ox": ox,
            "tone": tone,
            "delay": delay,
            "dur": dur
        })

print(f"Generated {len(particles)} deterministic particles!")
with open("assets/particles.json", "w") as f:
    json.dump(particles, f)
