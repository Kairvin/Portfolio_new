import './style.css';
import gsap from 'gsap';
import { collection, projectPath } from './collection.js';
import { profile } from './profile';
import { initTextScramble } from './text-scramble';
import { initPageTransitions, transitionTo } from './transitions';

const root = document.documentElement;
initTextScramble();
initPageTransitions();

export function navigateToProject(id: string) {
  const p = collection.find(p => p.id === id);
  if (p) transitionTo(projectPath(id), p.title, p.kind);
}

addEventListener('portfolio-open', e => navigateToProject((e as CustomEvent).detail));

for (const a of document.querySelectorAll<HTMLAnchorElement>('[data-email]')) {
  if (profile.email) {
    a.href = 'mailto:' + profile.email;
    a.hidden = false;
  }
}

const projectId = document.body.dataset.project;
if (projectId) {
  const live = profile.projectUrls[projectId];
  if (live && /^https:\/\//.test(live)) {
    document.querySelectorAll<HTMLAnchorElement>('[data-live]').forEach(a => {
      a.href = live;
      a.hidden = false;
    });
  }

  // Choreographed project detail entrance
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduced) {
    const top = document.querySelector<HTMLElement>('.detail-top');
    const h1 = document.querySelector<HTMLElement>('.detail-heading h1');
    const lead = document.querySelector<HTMLElement>('.detail-heading p');
    const preview = document.querySelector<HTMLElement>('.detail-preview');
    const controlsEl = document.querySelector<HTMLElement>('.detail-controls');
    const blocks = document.querySelectorAll<HTMLElement>('.detail-block');
    const next = document.querySelector<HTMLElement>('.detail-next');

    const tl = gsap.timeline({ delay: 0.15 });
    if (top) tl.fromTo(top, { y: -20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: 'power3.out' }, 0);
    if (h1) tl.fromTo(h1, { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, ease: 'power3.out' }, 0.05);
    if (lead) tl.fromTo(lead, { y: 25, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: 'power3.out' }, 0.15);
    if (preview) tl.fromTo(preview, { scale: 0.96, opacity: 0 }, { scale: 1, opacity: 1, duration: 1.0, ease: 'power3.out' }, 0.1);
    if (controlsEl) tl.fromTo(controlsEl.children, { y: 15, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.07, duration: 0.6, ease: 'power3.out' }, 0.35);

    // Scroll reveal for story blocks
    const blockObserver = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          gsap.fromTo(entry.target, { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, ease: 'power3.out' });
          blockObserver.unobserve(entry.target);
        }
      }
    }, { threshold: 0.15 });

    blocks.forEach(b => blockObserver.observe(b));
    if (next) blockObserver.observe(next);
  }
}

// Choreographed collection entrance
if (document.body.dataset.view === 'collection') {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduced) {
    const intro = document.querySelector('.collection-intro .intro');
    const h1 = document.querySelector('.collection-intro h1');
    const desc = document.querySelector('.collection-intro .hero-description');
    const peek = document.querySelector('.project-peek');
    const links = document.querySelectorAll('.project-links a');
    const tl = gsap.timeline({ delay: 0.15 });
    if (intro) tl.fromTo(intro, { y: -15, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: 'power3.out' }, 0);
    if (h1) tl.fromTo(h1, { y: 35, opacity: 0 }, { y: 0, opacity: 1, duration: 0.85, ease: 'power3.out' }, 0.08);
    if (desc) tl.fromTo(desc, { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.75, ease: 'power3.out' }, 0.18);
    if (peek) tl.fromTo(peek, { x: -20, opacity: 0 }, { x: 0, opacity: 1, duration: 0.75, ease: 'power3.out' }, 0.25);
    if (links.length) tl.fromTo(links, { y: 12, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.05, duration: 0.6, ease: 'power3.out' }, 0.3);
  }
}

const controls = document.querySelector('.detail-controls');
controls?.addEventListener('click', e => {
  const b = (e.target as Element).closest<HTMLButtonElement>('button');
  if (!b) return;
  // Tactile click scale feedback
  gsap.fromTo(b, { scale: 0.94 }, { scale: 1, duration: 0.3, ease: 'back.out(2)' });
  if (b.dataset.turn) document.dispatchEvent(new CustomEvent('portfolio-turn', { detail: Number(b.dataset.turn) }));
  if (b.hasAttribute('data-cap')) {
    const open = b.getAttribute('aria-pressed') !== 'true';
    b.setAttribute('aria-pressed', String(open));
    b.textContent = open ? 'Close cap' : 'Lift cap';
    document.dispatchEvent(new CustomEvent('portfolio-cap', { detail: open }));
  }
  if (b.dataset.screen) {
    document.dispatchEvent(new CustomEvent('portfolio-screen', { detail: Number(b.dataset.screen) }));
    controls.querySelectorAll('[data-screen]').forEach(el => el.setAttribute('aria-pressed', String(el === b)));
  }
});

let frameRequest = 0;
const frames = new Map<number, HTMLImageElement>();
const slider = document.querySelector<HTMLInputElement>('#walkthrough');
slider?.addEventListener('input', () => {
  const n = Number(slider.value), request = ++frameRequest;
  const show = () => {
    if (request === frameRequest) {
      document.querySelector<HTMLImageElement>('.detail-preview .poster')!.src = frames.get(n)!.src;
      const output = document.querySelector('output');
      if (output) output.textContent = `${Math.round(n / 49 * 100)}%`;
    }
  };
  if (frames.get(n)?.complete) { show(); return; }
  const img = new Image();
  frames.set(n, img);
  img.onload = show;
  img.src = '/assets/villa/' + String(n).padStart(2, '0') + '.jpg';
  if (frames.size > 15) frames.delete(frames.keys().next().value!);
});

const sceneHost = document.querySelector<HTMLElement>('#gallery, .detail-preview[data-scene]');
const sceneReady = sceneHost ? import('./gallery').then(m => m.startGallery(sceneHost)).catch(() => {
  sceneHost.querySelector('.gallery-loading')?.remove();
  const fallback = sceneHost.querySelector<HTMLElement>('.gallery-fallback');
  if (fallback) fallback.hidden = false;
  sceneHost.classList.add('scene-failed');
}) : Promise.resolve();

const menu = document.querySelector<HTMLIFrameElement>('.menu-preview');
const imagesReady = Promise.allSettled(Array.from(document.querySelectorAll<HTMLImageElement>('.detail-preview .poster')).map(img => img.decode()));
const menuReady = menu ? new Promise<void>(resolve => {
  if (menu.contentDocument?.readyState === 'complete') resolve();
  else menu.addEventListener('load', () => resolve(), { once: true });
}) : Promise.resolve();

Promise.race([Promise.allSettled([sceneReady, menuReady, imagesReady, document.fonts.ready]), new Promise(resolve => setTimeout(resolve, 8000))]).then(() => {
  root.classList.remove('arriving');
  document.body.removeAttribute('aria-busy');
});
