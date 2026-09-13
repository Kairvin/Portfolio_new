# Kairvin — Binary portrait

The homepage is a black and gray hero with a portrait constructed from literal zeros and ones. Each character falls independently into its own position, becoming a grayscale face over roughly six seconds. The final face is still until the visitor moves their pointer through it; displaced characters spring back. The Rebuild button restarts the formation.

## Hero implementation

Edit `index.html`, `src/hero.css`, `src/hero.ts`, `src/binary-particles.ts`, and `src/binary-face.ts`. The reference was transcribed during authoring into a sparse character layout and gray ink values in TypeScript. The renderer calls `fillText` with only `0` or `1`. The homepage has no image tags, image decoding, textures, `drawImage`, image fallback, external font, or image asset dependencies. The previous portrait PNG has been removed.

Desktop uses 2,146 characters; mobile uses a coarser layout with larger characters for legibility. Rendering stops after the animation settles, resumes for pointer interaction, and pauses in hidden tabs. Every page load and reload plays the full entrance, as does Rebuild. This explicitly requested entrance also runs with reduced motion enabled; the explicitly requested pointer repulsion is also always enabled. A 115-unit radial force pushes nearby characters away; damped springs restore their precise positions after pointer exit, cancellation, or window blur.

Validation: TypeScript and production build pass. The actual renderer was exercised with a native Canvas implementation: literal character output, intermediate fall frames, final settlement, idle frame shutdown, pointer displacement and exact restoration, repeated rebuilds, page-load replay, explicit replay, and mobile density all passed. Rendered desktop, mobile, and mid-animation frames were visually inspected. Browser layout and physical-device performance remain unmeasured.

The earlier rotating 3D collection remains at `/main/` with its existing project routes while the redesign proceeds section by section.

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
