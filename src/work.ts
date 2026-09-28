import gsap from 'gsap';
import { transitionTo } from './transitions';

/** Expand a project with smooth accordion easing, 3D tilt, and binary decode */
export function initSelectedWork() {
  const section = document.querySelector<HTMLElement>('.selected-work');
  const items = [...document.querySelectorAll<HTMLDetailsElement>('.work-item')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const hover = matchMedia('(hover: hover) and (pointer: fine)');

  // 1. Scroll-triggered entrance for the Selected Work section
  if (section && !reduced.matches) {
    const heading = section.querySelector('.work-heading');
    const summaries = section.querySelectorAll('.work-item summary');

    const sectionObserver = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          if (heading) {
            gsap.fromTo(heading.children,
              { y: 35, opacity: 0 },
              { y: 0, opacity: 1, duration: 0.85, stagger: 0.12, ease: 'power3.out' }
            );
          }
          gsap.fromTo(summaries,
            { y: 20, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.75, stagger: 0.08, ease: 'power3.out', delay: 0.1 }
          );
          sectionObserver.unobserve(entry.target);
        }
      }
    }, { threshold: 0.12 });

    sectionObserver.observe(section);
  }

  // 2. Interactive smooth accordion and binary canvas decode
  const controllers = new Map<HTMLDetailsElement, { play: () => void; stop: () => void; expand: () => void; collapse: (callback?: () => void) => void }>();

  // Intersection observer to play binary canvas when open item enters viewport
  const visibilityObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const item = entry.target as HTMLDetailsElement;
      if (entry.isIntersecting && item.open) controllers.get(item)?.play();
    }
  }, { threshold: .15 });

  for (const item of items) {
    const panel = item.querySelector<HTMLElement>('.work-panel')!;
    const preview = item.querySelector<HTMLElement>('.work-preview')!;
    const canvas = item.querySelector<HTMLCanvasElement>('canvas')!;
    const image = item.querySelector<HTMLImageElement>('img')!;
    const description = item.querySelector<HTMLElement>('.work-description')!;
    const summary = item.querySelector<HTMLElement>('summary')!;
    const ctx = canvas.getContext('2d');
    let frame = 0, generation = 0, played = false;
    let isAnimating = false;

    function stop() {
      generation++;
      cancelAnimationFrame(frame);
      frame = 0;
      canvas.style.visibility = 'hidden';
    }

    async function play() {
      if (!ctx || played || !item.open) return;
      played = true;
      if (reduced.matches) return;
      const version = ++generation;
      try { await image.decode(); } catch { return; }
      if (version !== generation || !item.open) return;
      const width = 800, height = 500, cell = 20;
      canvas.width = width; canvas.height = height;
      ctx.font = '14px monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const start = performance.now();
      const draw = (now: number) => {
        const elapsed = now - start;
        ctx.clearRect(0, 0, width, height);
        for (let y = 0; y < height; y += cell) {
          for (let x = 0; x < width; x += cell) {
            const seed = ((x / cell * 73 + y / cell * 157) % 101) / 101;
            const delay = x / width * 420 + y / height * 100 + seed * 260;
            const opacity = 1 - Math.max(0, Math.min(1, (elapsed - delay) / 280));
            if (!opacity) continue;
            ctx.globalAlpha = opacity;
            ctx.fillStyle = '#080808'; ctx.fillRect(x, y, cell, cell);
            ctx.fillStyle = seed > .55 ? '#bababa' : '#555';
            ctx.fillText((Math.floor(elapsed / 90) + x / cell + y / cell) % 2 ? '1' : '0', x + 10, y + 10);
          }
        }
        ctx.globalAlpha = 1;
        if (elapsed < 1100) frame = requestAnimationFrame(draw);
        else stop();
      };
      canvas.style.visibility = 'visible';
      draw(start);
    }

    function expand() {
      if (isAnimating) return;
      isAnimating = true;
      item.open = true;

      if (reduced.matches) {
        isAnimating = false;
        void play();
        return;
      }

      panel.style.height = 'auto';
      const targetHeight = panel.offsetHeight;
      panel.style.height = '0px';

      const tl = gsap.timeline({
        onComplete: () => {
          panel.style.height = 'auto';
          isAnimating = false;
        }
      });

      tl.to(panel, {
        height: targetHeight,
        opacity: 1,
        duration: 0.58,
        ease: 'power3.out'
      }, 0);

      tl.fromTo(preview,
        { scale: 0.94, opacity: 0.5 },
        { scale: 1, opacity: 1, duration: 0.68, ease: 'power2.out' },
        0.04
      );

      if (description) {
        tl.fromTo(description.children,
          { y: 22, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.55, stagger: 0.08, ease: 'power3.out' },
          0.1
        );
      }

      void play();
    }

    function collapse(callback?: () => void) {
      if (isAnimating) return;
      isAnimating = true;
      stop();
      played = false;

      if (reduced.matches) {
        item.open = false;
        isAnimating = false;
        callback?.();
        return;
      }

      const currentHeight = panel.offsetHeight;
      panel.style.height = currentHeight + 'px';

      gsap.to(panel, {
        height: 0,
        opacity: 0,
        duration: 0.42,
        ease: 'power3.inOut',
        onComplete: () => {
          item.open = false;
          panel.style.height = '';
          panel.style.opacity = '';
          isAnimating = false;
          callback?.();
        }
      });
    }

    controllers.set(item, { play, stop, expand, collapse });
    visibilityObserver.observe(item);

    // Smooth click handler
    summary.addEventListener('click', (e) => {
      e.preventDefault();
      if (isAnimating) return;

      if (item.open) {
        collapse();
      } else {
        for (const other of items) {
          if (other !== item && other.open) {
            controllers.get(other)?.collapse();
          }
        }
        expand();
      }
    });

    // Hover-to-expand with debounce
    let hoverTimer: ReturnType<typeof setTimeout>;
    summary.addEventListener('pointerenter', event => {
      if (!hover.matches || event.pointerType === 'touch' || item.open) return;
      hoverTimer = setTimeout(() => {
        if (items.some(other => other !== item && other.contains(document.activeElement))) return;
        for (const other of items) {
          if (other !== item && other.open) {
            controllers.get(other)?.collapse();
          }
        }
        expand();
      }, 160);
    });
    summary.addEventListener('pointerleave', () => clearTimeout(hoverTimer));
    summary.addEventListener('click', () => clearTimeout(hoverTimer));

    // 3. Interactive 3D tilt on preview
    if (preview && image && hover.matches && !reduced.matches) {
      preview.addEventListener('pointermove', (e) => {
        const rect = preview.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width - 0.5;
        const py = (e.clientY - rect.top) / rect.height - 0.5;
        gsap.to(image, {
          rotateY: px * 9,
          rotateX: -py * 9,
          scale: 1.03,
          duration: 0.4,
          ease: 'power1.out',
          transformPerspective: 900
        });
      });

      preview.addEventListener('pointerleave', () => {
        gsap.to(image, {
          rotateY: 0,
          rotateX: 0,
          scale: 1,
          duration: 0.6,
          ease: 'power2.out'
        });
      });
    }

    // 4. "View project ↗" click through transition
    const link = item.querySelector<HTMLAnchorElement>('.work-link');
    if (link) {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const title = item.querySelector('h3')?.textContent || '';
        const kind = item.querySelector('.work-kind')?.textContent || '';
        transitionTo(link.href, title, kind);
      });
    }
  }

  reduced.addEventListener('change', () => {
    if (reduced.matches) controllers.forEach(controller => controller.stop());
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) controllers.forEach(controller => controller.stop());
  });
}
