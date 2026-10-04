import gsap from 'gsap';
import {scrambleText} from './text-scramble';
import {initInstruments} from './instruments';
import {initFrames} from './frames';

/* The Exhibit.

   One scroll position drives everything: `--p` for the lamp and the dock's
   indicator, `portfolio-pose` for the object, and `data-current` for the note
   you are reading. Progress is measured against the track, so it is 0 while the
   title still owns the screen and 1 at the last note. Which note is current is
   measured from the notes themselves, which stays right in both the pinned
   desktop layout and the stacked mobile one. */

const clamp01 = (value: number) => (value < 0 ? 0 : value > 1 ? 1 : value);

export function initExhibit() {
  const exhibit = document.querySelector<HTMLElement>('.exhibit');
  if (!exhibit) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const track = exhibit.querySelector<HTMLElement>('.exhibit-track');
  const notes = Array.from(exhibit.querySelectorAll<HTMLElement>('.note'));

  if (exhibit.dataset.mode === 'vitrine' && !reduced) exhibit.dataset.pinned = 'true';

  initInstruments();
  const sequence = exhibit.querySelector<HTMLElement>('[data-frames]');
  if (sequence) initFrames(sequence);

  if (track && notes.length) {
    let pending = 0;
    let current = -1;

    const update = () => {
      pending = 0;
      const box = track.getBoundingClientRect();
      const range = box.height - innerHeight;
      const progress = range > 8 ? clamp01(-box.top / range) : 0;
      exhibit.style.setProperty('--p', progress.toFixed(4));

      const middle = innerHeight / 2;
      let index = 0;
      let nearest = Infinity;
      let local = 0;
      for (let i = 0; i < notes.length; i++) {
        const rect = notes[i].getBoundingClientRect();
        const distance = Math.abs(rect.top + rect.height / 2 - middle);
        if (distance < nearest) {
          nearest = distance;
          index = i;
          local = rect.height ? clamp01((middle - rect.top) / rect.height) : 0;
        }
      }
      if (index !== current) {
        current = index;
        notes.forEach((note, i) => note.toggleAttribute('data-current', i === index));
      }
      if (!reduced) document.dispatchEvent(new CustomEvent('portfolio-pose', {detail: {progress, note: index, local}}));
    };

    const schedule = () => {
      if (!pending) pending = requestAnimationFrame(update);
    };
    addEventListener('scroll', schedule, {passive: true});
    addEventListener('resize', schedule);
    update();
  }

  arrive(exhibit, reduced);
}

function arrive(exhibit: HTMLElement, reduced: boolean) {
  const root = document.documentElement;
  const lamp = exhibit.querySelector('.stage-lamp');
  const object = exhibit.querySelector('.vitrine, .menu-panel');
  const heading = exhibit.querySelector('.stage-heading');
  const dock = exhibit.querySelector('.dock');
  const title = exhibit.querySelector<HTMLElement>('.stage-title');

  if (reduced) {
    root.removeAttribute('data-arrive');
    return;
  }

  // Set the opening state before releasing the attribute that was holding it,
  // so there is never a frame of the finished page.
  if (lamp) gsap.set(lamp, {opacity: 0, scale: 0.55});
  if (object) gsap.set(object, {opacity: 0, y: 20});
  if (heading) gsap.set(heading, {opacity: 0, y: 28});
  if (dock) gsap.set(dock, {opacity: 0, y: 26});
  root.removeAttribute('data-arrive');

  const timeline = gsap.timeline({delay: 0.08});
  if (lamp) timeline.to(lamp, {opacity: 1, scale: 1, duration: 1.1, ease: 'power2.out'}, 0);
  if (object) timeline.to(object, {opacity: 1, y: 0, duration: 0.95, ease: 'power3.out'}, 0.12);
  if (heading) timeline.to(heading, {opacity: 1, y: 0, duration: 0.9, ease: 'power3.out'}, 0.24);
  if (dock) timeline.to(dock, {opacity: 1, y: 0, duration: 0.7, ease: 'power3.out'}, 0.62);

  // The title arrives as noise and settles into itself, the same vocabulary the
  // homepage uses for hovered text.
  if (title) {
    const text = title.textContent || '';
    const state = {revealed: 0};
    title.setAttribute('aria-busy', 'true');
    timeline.to(state, {
      revealed: text.length,
      duration: 0.66,
      ease: 'power2.inOut',
      onUpdate() {
        title.textContent = scrambleText(text, Math.floor(state.revealed));
      },
      onComplete() {
        title.textContent = text;
        title.removeAttribute('aria-busy');
      },
    }, 0.3);
  }
}
