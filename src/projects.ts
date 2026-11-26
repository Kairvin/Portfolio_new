import type { StreetController } from './street-scene';
import { collection, projectPath } from './collection.js';
import { initPageTransitions, transitionTo } from './transitions';

const stage = document.querySelector<HTMLElement>('#street-stage')!;
const picker = document.querySelector<HTMLElement>('#project-picker')!;
const buttons = [...picker.querySelectorAll<HTMLButtonElement>('[data-project]')];
const projects = buttons.map(button => collection.find(project =>
  project.id === (button.dataset.project === 'maison-rostand' ? 'rouge' : button.dataset.project)
)!);
const title = document.querySelector<HTMLElement>('#project-title')!;
const kind = document.querySelector<HTMLElement>('#project-kind')!;
const description = document.querySelector<HTMLElement>('#project-description')!;
const open = document.querySelector<HTMLAnchorElement>('#project-open')!;
const overview = document.querySelector<HTMLButtonElement>('#street-overview')!;
const motion = document.querySelector<HTMLButtonElement>('#motion-toggle')!;
const status = document.querySelector<HTMLElement>('#street-status')!;
const selectionStatus = document.querySelector<HTMLElement>('#selection-status')!;
const preference = matchMedia('(prefers-reduced-motion: reduce)');
let animate = !preference.matches;
let selected = -1;
let controller: StreetController | undefined;
let failed = false;
initPageTransitions();

function setMotion(enabled: boolean) {
  animate = enabled;
  motion.setAttribute('aria-pressed', String(enabled));
  motion.querySelector('span')!.textContent = enabled ? 'on' : 'off';
  controller?.setMotion(enabled);
}
preference.addEventListener('change', () => setMotion(!preference.matches));
motion.addEventListener('click', () => setMotion(!animate));

function select(index: number, instant = false, writeHash = true) {
  selected = index;
  const project = projects[index];
  title.textContent = project?.title ?? 'After hours';
  kind.textContent = project?.kind ?? 'Websites & interactive experiences';
  description.textContent = project?.description ?? (failed ? 'Choose a project below.' : 'Choose a project or tap a billboard.');
  open.hidden = !project;
  if (project) {
    open.href = projectPath(project.id);
    open.setAttribute('aria-label', 'Step inside ' + project.title);
  }
  buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(index === i)));
  controller?.select(index, instant);
  selectionStatus.textContent = project ? `${project.title}, project ${index + 1} of ${projects.length}. Step inside to open.` : 'Street overview';
  if (writeHash) {
    const url = new URL(location.href);
    url.hash = buttons[index]?.dataset.project ?? '';
    history.replaceState(history.state, '', url);
  }
}

function step(direction: number, instant = false) {
  const start = selected < 0 && direction < 0 ? 0 : selected;
  select((start + direction + projects.length) % projects.length, instant);
}
buttons.forEach((button, index) => button.addEventListener('click', e => {
  select(index);
  if (e.detail === 0) open.focus();
}));
picker.querySelector('#project-prev')!.addEventListener('click', () => step(-1));
picker.querySelector('#project-next')!.addEventListener('click', () => step(1));
overview.addEventListener('click', () => select(-1));
window.addEventListener('keydown', e => {
  if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.defaultPrevented) return;
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    e.preventDefault();
    step(e.key === 'ArrowRight' ? 1 : -1);
    buttons[selected].focus();
  } else if (e.key === 'Escape' && selected >= 0) {
    select(-1);
    overview.focus();
  }
});
function readHash() {
  if (location.hash === '#project-picker') return;
  select(buttons.findIndex(button => '#' + button.dataset.project === location.hash), true, false);
}
window.addEventListener('hashchange', readHash);
readHash();

open.addEventListener('click', e => {
  if (projects[selected]?.id !== 'sarkar' || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !animate) return;
  e.preventDefault();
  const rect = open.getBoundingClientRect();
  transitionTo(open.href, projects[selected].title, projects[selected].kind, {x: rect.left + rect.width / 2, y: rect.top + rect.height / 2});
});

let gesture: {x: number; y: number; id: number; moved: boolean} | undefined;
stage.addEventListener('pointerdown', e => {
  if (e.button !== 0 || !e.isPrimary || !controller) return;
  gesture = {x: e.clientX, y: e.clientY, id: e.pointerId, moved: false};
  stage.setPointerCapture(e.pointerId);
});
stage.addEventListener('pointermove', e => {
  if (e.pointerId !== gesture?.id || !gesture) return;
  const dx = e.clientX - gesture.x, dy = e.clientY - gesture.y;
  if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 16) { endGesture(e, true); return; }
  if (Math.abs(dx) > 8 || gesture.moved) {
    gesture.moved = true;
    stage.classList.add('is-dragging');
    controller?.drag(Math.max(-1, Math.min(1, dx / stage.clientWidth)));
  }
});
function endGesture(e: PointerEvent, cancel = false) {
  if (!gesture || e.pointerId !== gesture.id) return;
  const previous = gesture;
  gesture = undefined;
  stage.classList.remove('is-dragging');
  if (stage.hasPointerCapture(e.pointerId)) stage.releasePointerCapture(e.pointerId);
  const dx = e.clientX - previous.x;
  if (previous.moved && !cancel && Math.abs(dx) > 45) step(dx < 0 ? 1 : -1);
  else if (previous.moved) controller?.select(selected);
  else if (!cancel) {
    const hit = controller?.pick(e.clientX, e.clientY);
    if (hit === undefined) return;
    if (hit === selected) open.click();
    else select(hit);
  }
}
stage.addEventListener('pointerup', e => endGesture(e));
stage.addEventListener('lostpointercapture', e => endGesture(e, true));
stage.addEventListener('pointercancel', e => endGesture(e, true));

function showFallback() {
  failed = true;
  controller = undefined;
  motion.hidden = true;
  document.body.classList.remove('scene-ready');
  if (selected < 0) description.textContent = 'Choose a project below.';
  status.textContent = 'Street preview';
}
import('./street-scene').then(async ({createStreet}) => {
  const street = await createStreet(document.querySelector<HTMLCanvasElement>('#street-canvas')!, showFallback);
  if (failed) return;
  controller = street;
  setMotion(animate);
  street.select(selected, true);
  motion.hidden = false;
  status.textContent = '';
  document.body.classList.add('scene-ready');
}).catch(showFallback);
