/* The quick look.

   Selecting a billboard raises a card anchored to that sign. It is night glass,
   because it belongs to the street — but its one button is crimson, the only
   warm thing out here, which is what you are about to walk into.

   The anchor is read fresh on every camera move and on resize, and the card is
   clamped to the viewport so a sign near an edge never pushes it off screen. */

import type { SignBox } from './street-scene';

interface QuickProject {
  id: string;
  title: string;
  kind: string;
  description: string;
  href: string;
}

interface Options {
  onStepInside(project: QuickProject, origin: { x: number; y: number }): void;
}

export function mountQuickLook({ onStepInside }: Options) {
  const street = document.querySelector<HTMLElement>('.project-street');
  if (!street) return { show() {}, hide() {}, isOpen: () => false };

  const card = document.createElement('div');
  card.className = 'quick-look';
  card.hidden = true;
  card.innerHTML = `
    <p class="quick-kind"></p>
    <h2 class="quick-title"></h2>
    <p class="quick-description"></p>
    <div class="quick-actions">
      <button class="quick-enter" type="button">Step inside <span aria-hidden="true">↗</span></button>
      <button class="quick-dismiss" type="button" aria-label="Close the quick look">Close</button>
    </div>
  `;
  street.append(card);

  const kindEl = card.querySelector<HTMLElement>('.quick-kind')!;
  const titleEl = card.querySelector<HTMLElement>('.quick-title')!;
  const descriptionEl = card.querySelector<HTMLElement>('.quick-description')!;
  const enter = card.querySelector<HTMLButtonElement>('.quick-enter')!;
  const dismiss = card.querySelector<HTMLButtonElement>('.quick-dismiss')!;

  let current: QuickProject | undefined;
  let anchor: (() => SignBox | undefined) | undefined;
  let settle = 0;

  /* The camera is still travelling when the card is asked for, so the anchor is
     polled until two readings agree rather than trusting the first one. */
  function follow() {
    const sign = anchor?.();
    if (!sign) return false;
    const box = card.getBoundingClientRect();
    const margin = 16;
    const reach = 26;
    const width = box.width || 320;

    // Beside the sign, never across it: the artwork is the thing worth seeing.
    // Right of the sign by preference, left when that would run off the edge.
    let left = sign.right + reach;
    let side = 'right';
    if (left + width > innerWidth - margin) {
      left = sign.left - reach - width;
      side = 'left';
    }
    if (left < margin) {
      // The sign fills the frame, so there is no clear side. Keep it on the
      // right, where the leader still reads, and let it overlap.
      left = Math.min(sign.right + reach, innerWidth - margin - width);
      side = 'right';
    }
    left = Math.max(margin, left);

    // Top-aligned with the sign, so the two read as one object.
    let top = Math.max(margin, Math.min(sign.top, innerHeight - margin - box.height));

    // The leader leaves the card near the edge it shares with the sign. On a
    // sign taller than the card it stays in the upper third, where the two are
    // aligned, instead of trailing off the bottom corner.
    const leader = Math.max(24, Math.min(sign.y - top, box.height * 0.45));

    card.dataset.side = side;
    card.style.setProperty('--leader', `${Math.round(leader)}px`);
    card.style.left = `${Math.round(left)}px`;
    card.style.top = `${Math.round(top)}px`;
    return true;
  }

  function poll() {
    cancelAnimationFrame(settle);
    const until = performance.now() + 1400;
    let last: SignBox | undefined;
    const tick = () => {
      const sign = anchor?.();
      follow();
      if (sign && last && Math.abs(sign.x - last.x) < 0.5 && Math.abs(sign.y - last.y) < 0.5) return;
      last = sign;
      if (performance.now() < until) settle = requestAnimationFrame(tick);
    };
    settle = requestAnimationFrame(tick);
  }

  function place(project: QuickProject, getAnchor: () => SignBox | undefined) {
    current = project;
    anchor = getAnchor;
    kindEl.textContent = project.kind;
    titleEl.textContent = project.title;
    descriptionEl.textContent = project.description;
    // Measure it before it is on screen: the first painted frame is already in
    // position, so the card never slides in from wherever it happened to be.
    card.style.visibility = 'hidden';
    card.hidden = false;
    card.dataset.entering = 'true';
    cancelAnimationFrame(settle);
    reveal(performance.now() + 4000);
  }

  /* A project can be chosen from a link fragment before the scene has finished
     loading, so there may be no sign to anchor to yet. The card waits for one
     instead of painting itself somewhere arbitrary, and gives up if the scene
     never arrives — the street's own caption still carries the project. */
  function reveal(until: number) {
    if (!follow()) {
      if (performance.now() > until) { hide(); return; }
      settle = requestAnimationFrame(() => reveal(until));
      return;
    }
    card.style.visibility = '';
    delete card.dataset.entering;
    poll();
  }

  function hide() {
    current = undefined;
    anchor = undefined;
    cancelAnimationFrame(settle);
    if (card.hidden) return;
    delete card.dataset.entering;
    card.style.visibility = '';
    card.dataset.leaving = 'true';
    setTimeout(() => {
      delete card.dataset.leaving;
      if (!current) card.hidden = true;
    }, 220);
  }

  enter.addEventListener('click', () => {
    if (!current) return;
    const box = enter.getBoundingClientRect();
    onStepInside(current, { x: box.left + box.width / 2, y: box.top + box.height / 2 });
  });
  dismiss.addEventListener('click', hide);

  addEventListener('resize', () => {
    if (current) follow();
  });

  return {
    show(project: QuickProject, getAnchor: () => SignBox | undefined) {
      place(project, getAnchor);
    },
    hide,
    // The street asks this to tell a first tap on a sign from a second one.
    isOpen: () => current !== undefined,
  };
}
