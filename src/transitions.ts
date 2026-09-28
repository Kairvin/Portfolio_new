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
      <div class="cinematic-curtain"></div>
      <div class="cinematic-content">
        <div class="cinematic-orbit-wrap"><div class="cinematic-orbit"></div></div>
        <div class="cinematic-label">Entering project</div>
        <h2 class="cinematic-title"></h2>
        <p class="cinematic-meta"></p>
        <div class="cinematic-bar-wrap"><div class="cinematic-bar"></div></div>
      </div>
    `;
    document.body.append(el);
  }
  return el;
}

let isTransitioning = false;

export function transitionTo(targetUrl: string, title?: string, category?: string) {
  if (isTransitioning) return;
  isTransitioning = true;

  const overlay = getOrCreateOverlay();
  const curtain = overlay.querySelector<HTMLElement>('.cinematic-curtain')!;
  const content = overlay.querySelector<HTMLElement>('.cinematic-content')!;
  const titleEl = overlay.querySelector<HTMLElement>('.cinematic-title')!;
  const metaEl = overlay.querySelector<HTMLElement>('.cinematic-meta')!;
  const bar = overlay.querySelector<HTMLElement>('.cinematic-bar')!;

  const meta = getMetaForUrl(targetUrl, title, category);
  titleEl.textContent = meta.title;
  metaEl.textContent = meta.category;

  try {
    sessionStorage.setItem('portfolio-arrival-title', meta.title);
    sessionStorage.setItem('portfolio-arrival-category', meta.category);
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

  const tl = gsap.timeline({
    onComplete: () => {
      location.assign(targetUrl);
    }
  });

  gsap.set(curtain, { yPercent: 100 });
  gsap.set(content, { opacity: 0, y: 28 });
  gsap.set(bar, { scaleX: 0 });

  tl.to(curtain, {
    yPercent: 0,
    duration: 0.52,
    ease: 'power4.inOut'
  });

  tl.to(content, {
    opacity: 1,
    y: 0,
    duration: 0.4,
    ease: 'power3.out'
  }, '-=0.22');

  tl.to(bar, {
    scaleX: 1,
    duration: 0.35,
    ease: 'power2.inOut'
  }, '-=0.18');
}

export function handlePageArrival() {
  let arrivalTitle = '';
  let arrivalCategory = '';
  try {
    arrivalTitle = sessionStorage.getItem('portfolio-arrival-title') || '';
    arrivalCategory = sessionStorage.getItem('portfolio-arrival-category') || '';
  } catch {}

  if (!arrivalTitle) return;

  const overlay = getOrCreateOverlay();
  const curtain = overlay.querySelector<HTMLElement>('.cinematic-curtain')!;
  const content = overlay.querySelector<HTMLElement>('.cinematic-content')!;
  const titleEl = overlay.querySelector<HTMLElement>('.cinematic-title')!;
  const metaEl = overlay.querySelector<HTMLElement>('.cinematic-meta')!;
  const bar = overlay.querySelector<HTMLElement>('.cinematic-bar')!;

  titleEl.textContent = arrivalTitle;
  metaEl.textContent = arrivalCategory;

  overlay.classList.add('is-active');
  gsap.set(curtain, { yPercent: 0 });
  gsap.set(content, { opacity: 1, y: 0 });
  gsap.set(bar, { scaleX: 1 });

  const reveal = () => {
    try {
      sessionStorage.removeItem('portfolio-arrival-title');
      sessionStorage.removeItem('portfolio-arrival-category');
      sessionStorage.removeItem('portfolio-arrival');
    } catch {}

    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      overlay.classList.remove('is-active');
      return;
    }

    const tl = gsap.timeline({
      onComplete: () => {
        overlay.classList.remove('is-active');
        isTransitioning = false;
      }
    });

    tl.to(content, {
      opacity: 0,
      y: -24,
      duration: 0.32,
      ease: 'power2.in'
    });

    tl.to(curtain, {
      yPercent: -100,
      duration: 0.62,
      ease: 'power4.inOut'
    }, '-=0.14');
  };

  if (document.readyState === 'complete') {
    setTimeout(reveal, 140);
  } else {
    window.addEventListener('load', () => setTimeout(reveal, 140), { once: true });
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
      transitionTo(url.pathname, explicitTitle, explicitCategory);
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
