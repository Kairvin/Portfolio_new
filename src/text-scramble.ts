import './text-scramble.css';

const SYMBOLS = '!@#$%^&*()_+-=[]{}|;:<>?/~0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ#*+=§¥$';

/** Helper to pick a random rubbish symbol different from the source character */
export function getRandomSymbol(originalChar: string, random = Math.random): string {
  let sym: string;
  let attempts = 0;
  do {
    sym = SYMBOLS[Math.floor(random() * SYMBOLS.length)];
    attempts++;
  } while (sym.toLowerCase() === originalChar.toLowerCase() && attempts < 10);
  return sym;
}

/** Preserve the revealed prefix and replace only the unresolved characters. */
export function scrambleText(text: string, revealed: number, random = Math.random): string {
  return Array.from(text, (letter, index) => index < revealed || /\s/u.test(letter)
    ? letter : SYMBOLS[Math.floor(random() * SYMBOLS.length)]).join('');
}

interface CharController {
  element: HTMLElement;
  originalChar: string;
  originalEl: HTMLElement;
  noiseEl: HTMLElement;
  isHovered: boolean;
  trigger(): void;
  restore(): void;
}

export function initTextScramble(root: ParentNode = document) {
  const hover = matchMedia('(any-hover: hover)');

  const TICK_MS = 45;

  const activeChars = new Set<CharController>();
  const charMap = new WeakMap<HTMLElement, CharController>();
  let rafId = 0;
  let lastTick = 0;

  function scheduleTick() {
    if (!rafId && activeChars.size > 0) {
      lastTick = performance.now();
      rafId = requestAnimationFrame(tick);
    }
  }

  function tick(now: number) {
    rafId = 0;
    if (activeChars.size === 0) return;

    const elapsed = now - lastTick;
    if (elapsed >= TICK_MS) {
      lastTick = now;
      for (const char of Array.from(activeChars)) {
        if (char.isHovered) {
          char.noiseEl.textContent = getRandomSymbol(char.originalChar);
        } else {
          char.restore();
          activeChars.delete(char);
        }
      }
    }

    if (activeChars.size > 0) {
      rafId = requestAnimationFrame(tick);
    }
  }

  function restoreAll() {
    for (const char of Array.from(activeChars)) {
      char.restore();
    }
    activeChars.clear();
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  // Find target elements: explicit [data-scramble] and headings/paragraphs/buttons
  const rawElements = Array.from(
    root.querySelectorAll<HTMLElement>('[data-scramble], .introduction h1, .introduction p, .rebuild > span')
  );

  // Filter to avoid nested processing when an element contains child [data-scramble]
  const elements = rawElements.filter(el => {
    const hasDataScrambleChild = el.querySelector('[data-scramble]');
    if (hasDataScrambleChild && !el.hasAttribute('data-scramble')) {
      return false;
    }
    return true;
  });

  elements.forEach(element => {
    if (element.dataset.scrambleInit) return;
    element.dataset.scrambleInit = 'true';

    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    const textNodes: Text[] = [];
    while (walker.nextNode()) {
      const node = walker.currentNode as Text;
      if (node.textContent && node.textContent.trim().length > 0) {
        textNodes.push(node);
      }
    }

    for (const node of textNodes) {
      const fragment = document.createDocumentFragment();
      const text = node.textContent || '';
      // Keep a whole sentence available to assistive technology while the
      // visible character boxes change independently under the pointer.
      const accessibleText = document.createElement('span');
      accessibleText.className = 'scramble-accessible';
      accessibleText.textContent = text;
      fragment.append(accessibleText);
      const tokens = text.split(/(\s+)/u);

      for (const token of tokens) {
        if (!token) continue;
        if (/^\s+$/u.test(token)) {
          fragment.append(document.createTextNode(token));
          continue;
        }

        const word = document.createElement('span');
        word.className = 'scramble-word';
        word.setAttribute('aria-hidden', 'true');

        const chars = Array.from(token);
        for (const ch of chars) {
          const charSpan = document.createElement('span');
          charSpan.className = 'scramble-char';
          charSpan.dataset.char = ch;

          const origSpan = document.createElement('span');
          origSpan.className = 'scramble-original';
          origSpan.textContent = ch;

          const noiseSpan = document.createElement('span');
          noiseSpan.className = 'scramble-noise';
          noiseSpan.setAttribute('aria-hidden', 'true');
          noiseSpan.textContent = '';

          charSpan.append(origSpan, noiseSpan);
          word.append(charSpan);

          const controller: CharController = {
            element: charSpan,
            originalChar: ch,
            originalEl: origSpan,
            noiseEl: noiseSpan,
            isHovered: false,
            trigger() {
              this.isHovered = true;
              if (!activeChars.has(this)) {
                this.element.classList.add('is-scrambling');
                this.noiseEl.textContent = getRandomSymbol(this.originalChar);
                activeChars.add(this);
                scheduleTick();
              }
            },
            restore() {
              this.isHovered = false;
              this.element.classList.remove('is-scrambling');
              this.noiseEl.textContent = '';
              activeChars.delete(this);
            }
          };

          charMap.set(charSpan, controller);

          charSpan.addEventListener('pointerenter', (event: PointerEvent) => {
            if (event.pointerType === 'touch' && !hover.matches) return;
            controller.trigger();
          });

          charSpan.addEventListener('pointerleave', () => {
            controller.restore();
          });

          charSpan.addEventListener('pointercancel', () => {
            controller.restore();
          });
        }

        fragment.append(word);
      }

      node.replaceWith(fragment);
    }

    // Pointer move on container activates the letter directly under the pointer
    // and immediately restores any previously active characters that the pointer left
    element.addEventListener('pointermove', (event: PointerEvent) => {
      if (event.pointerType === 'touch' && !hover.matches) return;
      const direct = (event.target as HTMLElement)?.closest?.('.scramble-char') as HTMLElement | null;
      if (direct) {
        const ctrl = charMap.get(direct);
        if (ctrl) {
          ctrl.trigger();
        }
      }
      // Restore any characters in this element that are not under the cursor
      for (const char of Array.from(activeChars)) {
        if (char.element !== direct && element.contains(char.element)) {
          char.restore();
        }
      }
    });

    // When the mouse leaves the text element completely, immediately restore all characters
    element.addEventListener('pointerleave', () => {
      for (const char of Array.from(activeChars)) {
        if (element.contains(char.element)) {
          char.restore();
        }
      }
    });
  });

  // Global safety net: anywhere the pointer moves, any character not under the cursor is restored
  document.addEventListener('pointermove', (event: PointerEvent) => {
    if (activeChars.size === 0) return;
    const direct = (event.target as HTMLElement)?.closest?.('.scramble-char') as HTMLElement | null;
    for (const char of Array.from(activeChars)) {
      if (char.element !== direct) {
        char.restore();
      }
    }
  });

  window.addEventListener('blur', restoreAll);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) restoreAll();
  });
  window.addEventListener('pointercancel', restoreAll);
}
