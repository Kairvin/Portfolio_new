/* The Solstice walkthrough: fifty rendered frames scrubbed by scroll.

   Two <img> elements take turns so a frame is only ever shown after it has
   decoded — swapping `src` on a single visible image flashes. The loader warms
   the HTTP cache instead of holding decoded bitmaps: every fifth frame first, so
   a coarse scrub works within a second, then the frames between. Whatever you
   are looking at jumps the queue. */

const clamp01 = (value: number) => (value < 0 ? 0 : value > 1 ? 1 : value);

export function initFrames(host: HTMLElement) {
  const base = host.dataset.frames;
  const shipped = host.querySelector<HTMLImageElement>('.frame');
  if (!base || !shipped) return;
  const last = (Number(host.dataset.frameCount) || 1) - 1;
  const url = (n: number) => `${base}${String(n).padStart(2, '0')}.jpg`;

  const understudy = shipped.cloneNode() as HTMLImageElement;
  understudy.alt = '';
  understudy.setAttribute('aria-hidden', 'true');
  understudy.setAttribute('data-idle', '');
  host.append(understudy);

  let front = shipped;
  let back = understudy;
  let shown = 0;
  let target = 0;
  let override: number | null = null;
  let swapping = false;

  const warm = new Set([0]);
  const queue: number[] = [];
  for (let n = 5; n <= last; n += 5) queue.push(n);
  for (let n = 1; n <= last; n++) if (n % 5) queue.push(n);

  let loading = 0;
  function pump() {
    while (loading < 3 && queue.length) {
      const n = queue.shift()!;
      if (warm.has(n)) continue;
      loading++;
      const image = new Image();
      image.onload = () => {
        loading--;
        warm.add(n);
        render();
        pump();
      };
      image.onerror = () => {
        loading--;
        pump();
      };
      image.src = url(n);
    }
  }

  function prioritise(n: number) {
    if (warm.has(n)) return;
    const at = queue.indexOf(n);
    if (at > 0) {
      queue.splice(at, 1);
      queue.unshift(n);
    }
    pump();
  }

  function nearestWarm(n: number) {
    let best = shown;
    let distance = Infinity;
    for (const candidate of warm) {
      const d = Math.abs(candidate - n);
      if (d < distance) {
        distance = d;
        best = candidate;
      }
    }
    return best;
  }

  async function render() {
    const want = override ?? target;
    if (swapping || want === shown) return;
    prioritise(want);
    // Stand in with the closest frame already decoded, so a fast scrub keeps up.
    const pick = warm.has(want) ? want : nearestWarm(want);
    if (pick === shown) return;
    swapping = true;
    back.src = url(pick);
    try {
      await back.decode();
    } catch {
      swapping = false;
      return;
    }
    back.removeAttribute('data-idle');
    front.setAttribute('data-idle', '');
    [front, back] = [back, front];
    shown = pick;
    swapping = false;
    document.dispatchEvent(new CustomEvent('portfolio-state', {detail: {frame: shown}}));
    if ((override ?? target) !== shown) render();
  }

  // Scrolling reclaims authority over the walkthrough from the strip.
  document.addEventListener('portfolio-pose', event => {
    override = null;
    target = Math.round(clamp01((event as CustomEvent).detail.progress) * last);
    render();
  });
  document.addEventListener('portfolio-frame', event => {
    override = Math.max(0, Math.min(last, Math.round((event as CustomEvent).detail)));
    render();
  });

  document.dispatchEvent(new CustomEvent('portfolio-state', {detail: {frame: 0}}));
  setTimeout(pump, 400);
}
