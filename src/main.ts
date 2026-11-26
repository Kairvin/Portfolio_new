import './style.css';
import './exhibit.css';
import { collection, projectPath } from './collection.js';
import { profile } from './profile';
import { initTextScramble } from './text-scramble';
import { initPageTransitions, transitionTo } from './transitions';
import { initExhibit } from './exhibit';

const root = document.documentElement;
initTextScramble();
initPageTransitions();

export function navigateToProject(id: string) {
  const p = collection.find(p => p.id === id);
  if (!p) return;
  const href = projectPath(id);
  if (new URL(href, location.href).origin === location.origin) transitionTo(href, p.title, p.kind);
  else location.assign(href);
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

  // The exhibit owns everything inside the project: the pin, the sound of the
  // scroll, the instruments, and the arrival.
  initExhibit();
}

const sceneHost = document.querySelector<HTMLElement>('.vitrine[data-scene]');
const sceneReady = sceneHost ? import('./gallery').then(m => m.startGallery(sceneHost)).catch(() => {
  sceneHost.classList.add('scene-failed');
  const fallback = sceneHost.querySelector<HTMLElement>('.scene-fallback');
  if (fallback) fallback.hidden = false;
}) : Promise.resolve();

const menu = document.querySelector<HTMLIFrameElement>('.menu-panel iframe');
const imagesReady = Promise.allSettled(Array.from(document.querySelectorAll<HTMLImageElement>('.vitrine .poster')).map(img => img.decode()));
const menuReady = menu ? new Promise<void>(resolve => {
  if (menu.contentDocument?.readyState === 'complete') resolve();
  else menu.addEventListener('load', () => resolve(), { once: true });
}) : Promise.resolve();

Promise.race([Promise.allSettled([sceneReady, menuReady, imagesReady, document.fonts.ready]), new Promise(resolve => setTimeout(resolve, 8000))]).then(() => {
  root.classList.remove('arriving');
  document.body.removeAttribute('aria-busy');
});
