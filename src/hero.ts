/** One entrance: each binary grain falls under gravity, then stays put. */
const portrait = document.querySelector<HTMLElement>('.portrait')!;
const canvas = document.querySelector<HTMLCanvasElement>('.portrait-canvas')!;
const fallback = document.querySelector<HTMLImageElement>('.portrait-fallback')!;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
type Grain = {
  x: number; y: number; shade: number; digit: number;
  delay: number; flight: number; drift: number; landed: boolean;
};
async function formPortrait() {
  if (reducedMotion.matches) return;
  try { await fallback.decode(); } catch { return; }
  const width = 608, height = 640;
  const ratio = Math.min(devicePixelRatio || 1, 2);
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  const context = canvas.getContext('2d');
  if (!context) return;
  context.scale(ratio, ratio);

  // Average the source microtype into tonal samples without changing the asset.
  const sample = document.createElement('canvas');
  sample.width = width; sample.height = height;
  const sampling = sample.getContext('2d', { willReadFrequently: true });
  if (!sampling) return;
  sampling.filter = 'blur(1.5px)';
  sampling.drawImage(fallback, 0, 0, width, height);
  const pixels = sampling.getImageData(0, 0, width, height).data;
  const settled = document.createElement('canvas');
  settled.width = canvas.width; settled.height = canvas.height;
  const bed = settled.getContext('2d');
  if (!bed) return;
  bed.scale(ratio, ratio);

  // Cache glyphs and settled grains to keep the animation inexpensive.
  const atlas = document.createElement('canvas');
  atlas.width = 16 * 8 * ratio; atlas.height = 2 * 10 * ratio;
  const ink = atlas.getContext('2d')!;
  ink.scale(ratio, ratio);
  ink.font = '7px monospace';
  ink.textBaseline = 'top';
  for (let shade = 0; shade < 16; shade++) {
    const value = Math.round(28 + shade * 15);
    ink.fillStyle = `rgb(${value},${value},${value})`;
    ink.fillText('0', shade * 8, 0);
    ink.fillText('1', shade * 8, 10);
  }
  let seed = 73;
  const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const grains: Grain[] = [];
  for (let y = 26; y < height - 20; y += 5.7) {
    for (let x = 24; x < width - 24; x += 4.2) {
      const index = (Math.floor(y) * width + Math.floor(x)) * 4;
      const light = pixels[index] / 255;
      if (light < 0.031) continue;
      const tone = Math.min(1, Math.pow(light, 0.78) * 1.48);
      grains.push({
        x, y, shade: Math.min(15, Math.floor(tone * 15)),
        digit: random() > 0.5 ? 1 : 0,
        // Lower contours set first, with variation to make this feel like a pour.
        delay: 180 + (1 - y / height) * 2350 + random() * 850,
        flight: 920 + random() * 520,
        drift: (random() - 0.5) * 30, landed: false,
      });
    }
  }
  function stamp(target: CanvasRenderingContext2D, grain: Grain, x: number, y: number) {
    target.drawImage(atlas, grain.shade * 8 * ratio, grain.digit * 10 * ratio,
      8 * ratio, 10 * ratio, x, y, 8, 10);
  }
  let frame = 0, start = 0, last = 0, elapsed = 0;
  let remaining = grains.length;
  function render(now: number) {
    if (!start) { start = now; last = now; }
    elapsed += Math.min(now - last, 64);
    last = now;
    context!.clearRect(0, 0, width, height);
    for (const grain of grains) {
      if (grain.landed) continue;
      const progress = (elapsed - grain.delay) / grain.flight;
      if (progress < 0) continue;
      if (progress >= 1) {
        stamp(bed!, grain, grain.x, grain.y);
        grain.landed = true;
        remaining--;
      } else {
        const y = -18 + (grain.y + 18) * progress * progress;
        const x = grain.x + grain.drift * (1 - progress);
        stamp(context!, grain, x, y);
      }
    }
    context!.drawImage(settled, 0, 0, width, height);
    if (remaining) frame = requestAnimationFrame(render);
    else { portrait.dataset.state = 'settled'; cleanup(); }
  }
  const visibility = () => {
    cancelAnimationFrame(frame);
    if (!document.hidden) { last = performance.now(); frame = requestAnimationFrame(render); }
  };
  const motionChange = () => {
    if (reducedMotion.matches) {
      cancelAnimationFrame(frame);
      portrait.classList.remove('is-ready');
      cleanup();
    }
  };
  function cleanup() {
    document.removeEventListener('visibilitychange', visibility);
    reducedMotion.removeEventListener('change', motionChange);
  }
  if (reducedMotion.matches) return;
  document.addEventListener('visibilitychange', visibility);
  reducedMotion.addEventListener('change', motionChange);
  portrait.dataset.state = 'forming';
  portrait.classList.add('is-ready');
  frame = requestAnimationFrame(render);
}
void formPortrait();
