import { createGrains, placeFallingGrain, moveGrain, WIDTH, HEIGHT } from './binary-particles';

const portrait = document.querySelector<HTMLElement>('.portrait')!;
const canvas = document.querySelector<HTMLCanvasElement>('.portrait-canvas')!;
const rebuild = document.querySelector<HTMLButtonElement>('.rebuild')!;
const context = canvas.getContext('2d');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const compact = matchMedia('(max-width: 700px)');

// The renderer only draws literal text. No Image, image decoding, textures,
// drawImage, external fonts, image fallback or network requests are involved.
if (context) {
  const ctx = context;
  let grains = createGrains(compact.matches);
  let frame = 0, last = 0, elapsed = 0, pointerUntil = 0;
  let pointer: { x: number; y: number } | null = null;
  let forming = true;
  let drawOnce = true;
  const colors = Array.from({length: 256}, (_, n) => `rgb(${n}, ${n}, ${n})`);

  function configureCanvas() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = WIDTH * dpr;
    canvas.height = HEIGHT * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.font = `500 ${compact.matches ? 20 : 11}px "Courier New", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    drawOnce = true;
  }
  function schedule() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(render);
  }
  function render(now: number) {
    frame = 0;
    const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
    last = now;
    elapsed += dt * 1000;
    if (pointer && now > pointerUntil) pointer = null;
    let moving = false, waiting = 0;
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    for (const grain of grains) {
      if (forming && !grain.settled) {
        if (elapsed < grain.delay) { waiting++; continue; }
        const progress = placeFallingGrain(grain, elapsed);
        // Bright moving glyphs stay readable; ink changes only as they stick.
        const landing = Math.max(0, (progress - .88) / .12);
        const light = Math.round(200 + (grain.tone - 200) * landing);
        ctx.fillStyle = colors[light];
        ctx.fillText(grain.digit, grain.x, grain.y);
        if (!grain.settled) waiting++;
        continue;
      }
      // The requested direct pointer interaction is enabled for every visitor.
      // Two small simulation steps keep the spring stable after slow frames.
      moving = moveGrain(grain, dt / 2, pointer) || moving;
      moving = moveGrain(grain, dt / 2, pointer) || moving;
      ctx.fillStyle = colors[grain.tone];
      ctx.fillText(grain.digit, grain.tx + grain.ox, grain.ty + grain.oy);
    }
    if (forming && waiting === 0) {
      forming = false;
      portrait.dataset.state = 'settled';
      portrait.setAttribute('aria-label', 'Kairvin’s portrait made entirely of zeros and ones. Move your pointer across it to scatter the characters.');
    }
    drawOnce = false;
    if (forming || moving || pointer) schedule();
  }
  function restart(animate: boolean) {
    cancelAnimationFrame(frame); frame = 0;
    grains = createGrains(compact.matches);
    forming = animate;
    elapsed = 0; last = 0; pointer = null;
    if (!animate) grains.forEach(grain => { grain.settled = true; });
    portrait.dataset.state = animate ? 'forming' : 'settled';
    configureCanvas();
    schedule();
  }
  function repel(event: PointerEvent) {
    if (event.pointerType === 'touch') return;
    const rect = canvas.getBoundingClientRect();
    pointer = { x: (event.clientX - rect.left) / rect.width * WIDTH, y: (event.clientY - rect.top) / rect.height * HEIGHT };
    pointerUntil = Infinity;
    if (!frame) last = 0;
    schedule();
  }
  function release() {
    pointer = null;
    if (!frame) last = 0;
    schedule();
  }
  canvas.addEventListener('pointerenter', repel);
  canvas.addEventListener('pointermove', repel);
  canvas.addEventListener('pointerleave', release);
  canvas.addEventListener('pointercancel', release);
  window.addEventListener('blur', release);
  canvas.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'touch') { repel(event); return; }
    const rect = canvas.getBoundingClientRect();
    pointer = { x: (event.clientX - rect.left) / rect.width * WIDTH, y: (event.clientY - rect.top) / rect.height * HEIGHT };
    pointerUntil = performance.now() + 180;
    if (!frame) last = 0;
    schedule();
  });
  // Both page loads and Rebuild play the full entrance, as requested.
  // Direct pointer repulsion also stays enabled, as explicitly requested.
  rebuild.addEventListener('click', () => restart(true));
  reducedMotion.addEventListener('change', () => restart(!reducedMotion.matches));
  compact.addEventListener('change', () => restart(false));
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { pointer = null; cancelAnimationFrame(frame); frame = 0; }
    else { last = 0; if (forming || pointer || drawOnce || grains.some(g => g.ox || g.oy)) schedule(); }
  });
  restart(true);
}
