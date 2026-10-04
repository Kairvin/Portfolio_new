/* The instrument dock.

   Each control is a real input, and each one *reads* the object as well as
   writing to it: a turn driven by scroll moves the dial's mark, and a cap lifted
   by scroll raises the lever's handle. The scene reports back on
   `portfolio-state`; controls send changes out on `portfolio-turn`,
   `portfolio-cap` and `portfolio-frame`. */

const TAU = Math.PI * 2;
const clamp01 = (value: number) => (value < 0 ? 0 : value > 1 ? 1 : value);
const send = (name: string, detail: unknown) => document.dispatchEvent(new CustomEvent(name, {detail}));

interface SceneState {
  turn?: number;
  lift?: number;
  frame?: number;
}

export function initInstruments() {
  const readouts: ((state: SceneState) => void)[] = [];
  let lift = 0;

  const dial = document.querySelector<HTMLElement>('[data-dial]');
  if (dial) {
    const mark = dial.querySelector<HTMLElement>('.dial-mark');
    const value = document.querySelector<HTMLElement>('[data-dial-value]');
    let last = 0;

    const angleAt = (event: PointerEvent) => {
      const box = dial.getBoundingClientRect();
      return Math.atan2(event.clientY - box.top - box.height / 2, event.clientX - box.left - box.width / 2);
    };
    const release = (event: PointerEvent) => {
      if (dial.hasPointerCapture(event.pointerId)) dial.releasePointerCapture(event.pointerId);
      delete dial.dataset.live;
    };

    dial.addEventListener('pointerdown', event => {
      event.preventDefault();
      dial.setPointerCapture(event.pointerId);
      dial.dataset.live = 'true';
      last = angleAt(event);
    });
    dial.addEventListener('pointermove', event => {
      if (!dial.hasPointerCapture(event.pointerId)) return;
      const angle = angleAt(event);
      let delta = angle - last;
      if (delta > Math.PI) delta -= TAU;
      else if (delta < -Math.PI) delta += TAU;
      last = angle;
      send('portfolio-turn', delta);
    });
    dial.addEventListener('pointerup', release);
    dial.addEventListener('pointercancel', release);
    dial.addEventListener('keydown', event => {
      const step = event.key === 'ArrowRight' || event.key === 'ArrowUp' ? 1
        : event.key === 'ArrowLeft' || event.key === 'ArrowDown' ? -1 : 0;
      if (!step) return;
      event.preventDefault();
      send('portfolio-turn', (step * TAU) / 24);
    });

    readouts.push(state => {
      if (state.turn === undefined) return;
      const degrees = Math.round(state.turn);
      if (mark) mark.style.transform = `rotate(${degrees}deg)`;
      if (value) value.textContent = `${degrees}°`;
      dial.setAttribute('aria-valuenow', String(degrees));
      dial.setAttribute('aria-valuetext', `${degrees} degrees`);
    });
  }

  const lever = document.querySelector<HTMLElement>('[data-lever]');
  if (lever) {
    const value = document.querySelector<HTMLElement>('[data-lever-value]');
    let travel = 0;
    let startY = 0;

    const liftAt = (event: PointerEvent) => {
      const box = lever.getBoundingClientRect();
      return clamp01((box.bottom - 9 - event.clientY) / (box.height - 18));
    };

    lever.addEventListener('pointerdown', event => {
      event.preventDefault();
      lever.setPointerCapture(event.pointerId);
      startY = event.clientY;
      travel = 0;
    });
    lever.addEventListener('pointermove', event => {
      if (!lever.hasPointerCapture(event.pointerId)) return;
      travel = Math.max(travel, Math.abs(event.clientY - startY));
      if (travel > 4) send('portfolio-cap', liftAt(event));
    });
    lever.addEventListener('pointerup', event => {
      if (!lever.hasPointerCapture(event.pointerId)) return;
      lever.releasePointerCapture(event.pointerId);
      // A tap toggles; a drag has already set the lift it travelled to.
      if (travel <= 4) send('portfolio-cap', lift < 0.5);
    });
    lever.addEventListener('pointercancel', event => {
      if (lever.hasPointerCapture(event.pointerId)) lever.releasePointerCapture(event.pointerId);
    });
    lever.addEventListener('keydown', event => {
      if (event.key !== ' ' && event.key !== 'Enter') return;
      event.preventDefault();
      send('portfolio-cap', lift < 0.5);
    });

    readouts.push(state => {
      if (state.lift === undefined) return;
      lift = state.lift;
      lever.style.setProperty('--lift', lift.toFixed(3));
      lever.setAttribute('aria-checked', String(lift > 0.5));
      if (value) value.textContent = lift < 0.04 ? 'Closed' : lift > 0.96 ? 'Lifted' : `${Math.round(lift * 100)}% lifted`;
    });
  }

  const strip = document.querySelector<HTMLElement>('[data-strip]');
  const range = strip?.querySelector('input');
  if (strip && range) {
    const value = document.querySelector<HTMLElement>('[data-strip-value]');
    const max = Number(range.max) || 1;
    range.addEventListener('input', () => send('portfolio-frame', Number(range.value)));

    readouts.push(state => {
      if (state.frame === undefined) return;
      range.value = String(state.frame);
      strip.style.setProperty('--frame', (state.frame / max).toFixed(4));
      if (value) value.textContent = `Frame ${state.frame + 1} of ${max + 1}`;
    });
  }

  const reel = document.querySelector<HTMLElement>('.reel');
  if (reel) {
    const screens = Array.from(reel.querySelectorAll<HTMLButtonElement>('[data-screen]'));
    const note = reel.closest('.note');
    const noteIndex = note?.parentElement ? Array.prototype.indexOf.call(note.parentElement.children, note) : -1;
    let current = 0;

    const show = (index: number) => {
      if (index === current) return;
      current = index;
      screens.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
      send('portfolio-screen', index);
    };

    reel.addEventListener('click', event => {
      const button = (event.target as Element).closest<HTMLButtonElement>('[data-screen]');
      if (button) show(Number(button.dataset.screen));
    });

    // While this note is the one being read, the screens advance with it.
    // `local` is how far through that note the reader is, so the fifth screen
    // arrives exactly as the writing runs out.
    document.addEventListener('portfolio-pose', event => {
      const {note: active, local} = (event as CustomEvent).detail;
      if (active !== noteIndex) return;
      show(Math.min(screens.length - 1, Math.floor(clamp01(local) * screens.length)));
    });
  }

  if (readouts.length) {
    document.addEventListener('portfolio-state', event => {
      const state = (event as CustomEvent).detail as SceneState;
      for (const apply of readouts) apply(state);
    });
  }
}
