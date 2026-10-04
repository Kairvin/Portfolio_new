import gsap from 'gsap';
import './transitions.css';

const PROJECT_META: Record<string, { title: string; category: string }> = {
  sarkar: { title: 'Sarkar', category: 'Fragrance experience' },
  solstice: { title: 'Solstice', category: 'Architectural storytelling' },
  menu: { title: 'Maison Rostand', category: 'Interactive restaurant menu' },
  rouge: { title: 'Maison Rostand', category: 'Interactive restaurant menu' },
  namarupa: { title: 'Namarupa', category: 'Mobile application' },
  lab: { title: 'LabVerse', category: 'Interactive laboratory' },
  labverse: { title: 'LabVerse', category: 'Interactive laboratory' },
  collection: { title: 'Projects after hours', category: 'Websites & interactive experiences' },
  projects: { title: 'Projects after hours', category: 'Websites & interactive experiences' },
  home: { title: 'Kairvin', category: 'Design & creative development' },
};

function getMetaForUrl(url: string, explicitTitle?: string, explicitCategory?: string): { title: string; category: string } {
  if (explicitTitle) {
    return { title: explicitTitle, category: explicitCategory || 'Selected work' };
  }
  const clean = url.replace(/\/$/, '').toLowerCase();
  for (const [key, val] of Object.entries(PROJECT_META)) {
    if (clean.endsWith(key) || clean.includes('/' + key + '/')) {
      return val;
    }
  }
  if (clean === '' || clean.endsWith('.html') && clean.includes('index')) {
    return PROJECT_META.home;
  }
  if (clean.includes('/main')) {
    return PROJECT_META.collection;
  }
  return { title: 'Exploring', category: 'Interactive experience' };
}

function getOrCreateOverlay(): HTMLElement {
  let el = document.getElementById('cinematic-transition');
  if (!el) {
    el = document.createElement('div');
    el.id = 'cinematic-transition';
    el.className = 'cinematic-transition';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = `
      <div class="cinematic-iris"></div>
      <div class="cinematic-content">
        <h2 class="cinematic-title"></h2>
        <p class="cinematic-meta"></p>
      </div>
    `;
    document.body.append(el);
  }
  return el;
}

/* The iris is a fixed-size disc that scales. Given where it should open from,
   it is sized to reach the furthest corner so `scale(1)` covers the viewport
   from any origin, then offset so its centre sits there. */
function placeIris(iris: HTMLElement, origin?: { x: number; y: number }) {
  const x = origin?.x ?? innerWidth / 2;
  const y = origin?.y ?? innerHeight / 2;
  const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const size = reach * 2 + 4;
  iris.style.setProperty('--iris-size', `${size}px`);
  iris.style.left = `${x}px`;
  iris.style.top = `${y}px`;
}

let isTransitioning = false;
let arrivalOrigin: { x: number; y: number } | undefined;

export function transitionTo(targetUrl: string, title?: string, category?: string, origin?: { x: number; y: number }) {
  if (isTransitioning) return;
  isTransitioning = true;

  const overlay = getOrCreateOverlay();
  const iris = overlay.querySelector<HTMLElement>('.cinematic-iris')!;
  const content = overlay.querySelector<HTMLElement>('.cinematic-content')!;
  const titleEl = overlay.querySelector<HTMLElement>('.cinematic-title')!;
  const metaEl = overlay.querySelector<HTMLElement>('.cinematic-meta')!;

  const meta = getMetaForUrl(targetUrl, title, category);
  titleEl.textContent = meta.title;
  metaEl.textContent = meta.category;

  try {
    sessionStorage.setItem('portfolio-arrival-title', meta.title);
    sessionStorage.setItem('portfolio-arrival-category', meta.category);
    // Where the disc opened from, so the destination closes the same iris in
    // the same place rather than inventing a second, unrelated movement.
    if (origin) sessionStorage.setItem('portfolio-arrival-origin', `${origin.x},${origin.y}`);
    else sessionStorage.removeItem('portfolio-arrival-origin');
  } catch {}

  // Prefetch
  const link = document.createElement('link');
  link.rel = 'prefetch';
  link.href = targetUrl;
  document.head.append(link);

  overlay.classList.add('is-active');

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) {
    location.assign(targetUrl);
    return;
  }

  placeIris(iris, origin);
  gsap.set(iris, { scale: 0 });
  gsap.set(content, { opacity: 0, y: 22 });

  const tl = gsap.timeline({
    onComplete: () => {
      location.assign(targetUrl);
    }
  });

  tl.to(iris, { scale: 1, duration: 0.62, ease: 'power3.inOut' });
  // The title rises into the disc once it is already most of the way open, so
  // the words never race the aperture.
  tl.to(content, { opacity: 1, y: 0, duration: 0.42, ease: 'power3.out' }, '-=0.24');
}

export function handlePageArrival() {
  let arrivalTitle = '';
  let arrivalCategory = '';
  try {
    arrivalTitle = sessionStorage.getItem('portfolio-arrival-title') || '';
    arrivalCategory = sessionStorage.getItem('portfolio-arrival-category') || '';
    const raw = sessionStorage.getItem('portfolio-arrival-origin');
    if (raw) {
      const [x, y] = raw.split(',').map(Number);
      if (Number.isFinite(x) && Number.isFinite(y)) arrivalOrigin = { x, y };
    }
  } catch {}

  if (!arrivalTitle) return;

  const overlay = getOrCreateOverlay();
  const iris = overlay.querySelector<HTMLElement>('.cinematic-iris')!;
  const content = overlay.querySelector<HTMLElement>('.cinematic-content')!;
  const titleEl = overlay.querySelector<HTMLElement>('.cinematic-title')!;
  const metaEl = overlay.querySelector<HTMLElement>('.cinematic-meta')!;

  titleEl.textContent = arrivalTitle;
  metaEl.textContent = arrivalCategory;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) {
    try {
      sessionStorage.removeItem('portfolio-arrival-title');
      sessionStorage.removeItem('portfolio-arrival-category');
      sessionStorage.removeItem('portfolio-arrival-origin');
    } catch {}
    return;
  }

  overlay.classList.add('is-active');
  placeIris(iris, arrivalOrigin);
  gsap.set(iris, { scale: 1 });
  gsap.set(content, { opacity: 1, y: 0 });

  const reveal = () => {
    try {
      sessionStorage.removeItem('portfolio-arrival-title');
      sessionStorage.removeItem('portfolio-arrival-category');
      sessionStorage.removeItem('portfolio-arrival-origin');
    } catch {}

    const tl = gsap.timeline({
      onComplete: () => {
        overlay.classList.remove('is-active');
        isTransitioning = false;
      }
    });

    // The title leaves with the narrowing aperture, not before it.
    tl.to(content, { opacity: 0, y: -18, duration: 0.3, ease: 'power2.in' }, 0);
    tl.to(iris, { scale: 0, duration: 0.66, ease: 'power3.inOut' }, 0.1);
  };

  if (document.readyState === 'complete') {
    setTimeout(reveal, 120);
  } else {
    window.addEventListener('load', () => setTimeout(reveal, 120), { once: true });
  }
}

export function initPageTransitions() {
  handlePageArrival();

  document.addEventListener('click', e => {
    const a = (e.target as Element).closest<HTMLAnchorElement>('a[href]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0 || a.target === '_blank' || a.hasAttribute('download')) return;

    const href = a.getAttribute('href');
    if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return;

    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || url.hash || url.pathname === location.pathname) return;

    // Intercept navigation to collection, projects, and home
    if (url.pathname === '/' || url.pathname.startsWith('/main/')) {
      e.preventDefault();
      const explicitTitle = a.getAttribute('data-project-title') || a.querySelector('h3')?.textContent || undefined;
      const explicitCategory = a.getAttribute('data-project-kind') || a.querySelector('.work-kind')?.textContent || undefined;
      const box = a.getBoundingClientRect();
      transitionTo(url.pathname, explicitTitle, explicitCategory, { x: box.left + box.width / 2, y: box.top + box.height / 2 });
    }
  });

  window.addEventListener('pageshow', e => {
    if (e.persisted) {
      isTransitioning = false;
      const el = document.getElementById('cinematic-transition');
      if (el) el.classList.remove('is-active');
    }
  });
}
