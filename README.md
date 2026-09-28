# Kairvin — Binary portrait

The homepage is a black and gray hero with a portrait constructed from literal zeros and ones. Each character falls independently into its own position, becoming a grayscale face over roughly six seconds. The final face is still until the visitor moves their pointer through it; displaced characters spring back. The Rebuild button restarts the formation. Hovering any hero text or the Rebuild label triggers single-letter scrambling: individual characters convert to random symbols that flicker while hovered and return to their original letter upon cursor departure. Pointer interaction operates at the single-letter level rather than whole words or sentences. Text dimensions, line wrapping, and accessibility remain unchanged. This behavior lives in `src/text-scramble.ts` and its shared stylesheet. The original sentences remain available to screen readers while the visible symbols change.

## Hero implementation

Edit `index.html`, `src/hero.css`, `src/hero.ts`, `src/binary-particles.ts`, and `src/binary-face.ts`. The reference was transcribed during authoring into a sparse character layout and gray ink values in TypeScript. The renderer calls `fillText` with only `0` or `1`. The homepage has no image tags, image decoding, textures, `drawImage`, image fallback, external font, or image asset dependencies. The previous portrait PNG has been removed.

Desktop uses 2,146 characters; mobile uses a coarser layout with larger characters for legibility. Rendering stops after the animation settles, resumes for pointer interaction, and pauses in hidden tabs. Every page load and reload plays the full entrance, as does Rebuild. This explicitly requested entrance also runs with reduced motion enabled; the explicitly requested pointer repulsion is also always enabled. A 115-unit radial force pushes nearby characters away; damped springs restore their precise positions after pointer exit, cancellation, or window blur.

Validation: TypeScript and production build pass. The actual renderer was exercised with a native Canvas implementation: literal character output, intermediate fall frames, final settlement, idle frame shutdown, pointer displacement and exact restoration, repeated rebuilds, page-load replay, explicit replay, and mobile density all passed. Rendered desktop, mobile, and mid-animation frames were visually inspected. Desktop and mobile browser layouts have been checked; physical-device performance remains unmeasured.

The hero’s **Explore projects** link opens the dedicated `/projects/` street. The old homepage project disclosures are no longer mounted; `/main/` redirects to the new street.

## Develop

Run `npm install`, then `npm run dev`. Build with `npm run build`; preview with `npm run preview`. Vite outputs static pages to `dist`. The build generates the legacy collection redirect and project detail pages from `scripts/collection.html`, `scripts/pages.mjs`, `src/collection.js` and `src/project-seed.js`; edit those sources instead of generated HTML.

## Projects after hours

`/projects/` displays the reviewed Blender night street as an interactive, full-screen scene. Lit billboards showcase Sarkar, Solstice, Maison Rostand, and LabVerse. Pedestrians move continuously while the page is visible, including for visitors with reduced motion enabled, as explicitly requested. Walking paths reverse with a turn at their ends so they do not teleport back to the start. Hidden tabs stop rendering and resume on return.

Select a project with the four buttons, previous/next controls, left/right arrow keys, or a horizontal swipe. Pointer selections move the camera smoothly to the corresponding billboard; keyboard selections change the view immediately. Clicking a billboard selects it; clicking the selected billboard or **View project** opens its existing detail page. **Street view** or Escape returns to the overview. Project selections can be linked directly with URL fragments such as `/projects/#sarkar`.

The 2.6 MB Draco-compressed scene loads separately from the hero. WebGL failures retain the rendered night-street poster and working project links. Responsive camera framing and a two-column mobile picker keep the controls accessible on narrow screens.

Edit `projects/index.html`, `src/projects.ts`, `src/projects.css`, and `src/street-scene.ts`. The Blender source, render previews, and export script live in `../output/night-street/`. The browser adds real-time lighting, soft road reflections, bloom, camera transitions, and looping pedestrian playback.

Project detail routes remain `/main/sarkar/`, `/main/solstice/`, `/main/menu/`, `/main/namarupa/`, and `/main/lab/`. Namarupa remains available as a standalone detail page. Previous `/work/` links redirect to the corresponding pages.

## Assets and configuration

Original project folders remain untouched. Copied assets are in `public/assets`; the adapted supplied menu is in `public/menu-preview`. The villa preserves the source geometry and PBR maps, with 1024px textures and Draco compression. Real-time browser lighting differs from the original offline render; the detail page also shows original renders.

`src/profile.ts` contains the optional business email, live project URLs and future iPhone image paths. Empty contact and live URL fields hide their links. See `ASSETS_NEEDED.md` for outstanding inputs. Public models and images are already processed, so normal builds do not require Blender or Python.

This portfolio presents independent projects without invented client commissions, launches or performance metrics. Browser checks cover desktop and mobile layouts; physical-device performance remains unmeasured.

## Validation

TypeScript and the production build pass. Browser checks cover all four camera views, desktop and mobile framing, keyboard navigation, swipe wrapping, billboard links, detail-page return navigation, the hero Projects link, and per-letter hover symbols with restoration. The street continues moving after the camera settles. The current changes are available in the local preview and have not been deployed.
