# Kairvin — Binary portrait

The redesigned homepage is a minimal black and gray hero: a binary portrait on the left and a short introduction on the right. On load, individual zeros and ones fall into place over roughly five seconds, then become still. Mobile stacks the portrait above the introduction. Reduced-motion preferences and unavailable canvas rendering use the supplied static portrait.

The earlier rotating 3D collection remains at `/main/` with its existing project routes while the redesign proceeds section by section.

## Hero implementation

Edit `index.html`, `src/hero.css`, and `src/hero.ts`. The original supplied portrait is `public/assets/binary-portrait.png`; the canvas samples its tones and renders actual 0/1 glyphs. A glyph atlas and cached settled particles reduce repeated drawing. The animation pauses in hidden tabs and stops after assembly. Reload to replay.

Validation: TypeScript and production build pass. A simulated animation lifecycle verifies settlement, stopped frame scheduling, reduced-motion startup, and preference changes during animation. Browser appearance and physical-device performance have not been measured.

## Develop

Run `npm install`, then `npm run dev`. Build with `npm run build`; preview with `npm run preview`. Vite outputs static pages to `dist`. The build generates the legacy collection and project pages from `scripts/collection.html`, `scripts/pages.mjs`, `src/collection.js` and `src/project-seed.js`; edit those sources instead of generated HTML.

## Collection

- Sarkar: original fragrance model, reflective studio lighting and cap interaction.
- Solstice: textured villa exported from the supplied Blender scene, with original rendered walkthrough frames on its project page.
- Maison Rostand: the supplied interactive restaurant menu, including page turns, zoom and magnifier.
- Namarupa: a phone with the original app icon until the requested iPhone images arrive.
- LabVerse: the supplied stereo microscope, with interactive inspection.

The platform rotates continuously while visible. Objects move around its circumference; hover or keyboard focus lifts the selected object and reveals its description. Dragging adjusts rotation. Motion is always enabled as requested, with no motion toggle. Native page scrolling is retained on mobile. Focusable project links and static image fallbacks provide navigation without WebGL.

Project routes are `/main/sarkar/`, `/main/solstice/`, `/main/menu/`, `/main/namarupa/` and `/main/lab/`. Previous `/work/` links redirect to their corresponding pages. Experiments are held outside the active collection and their former links return to the homepage.

## Assets and configuration

Original project folders remain untouched. Copied assets are in `public/assets`; the adapted supplied menu is in `public/menu-preview`. The villa preserves the source geometry and PBR maps, with 1024px textures and Draco compression. Real-time browser lighting differs from the original offline render; the detail page also shows original renders.

`src/profile.ts` contains the optional business email, live project URLs and future iPhone image paths. Empty contact and live URL fields hide their links. See `ASSETS_NEEDED.md` for outstanding inputs. Public models and images are already processed, so normal builds do not require Blender or Python.

This portfolio presents independent projects without invented client commissions, launches or performance metrics. Browser checks cover desktop and mobile layouts; physical-device performance remains unmeasured.
