# Kairvin — Binary portrait

The homepage is a black and gray hero with a portrait constructed from literal zeros and ones. Each character falls independently into its own position, becoming a grayscale face over roughly six seconds. The final face is still until the visitor moves their pointer through it; displaced characters spring back. The Rebuild button restarts the formation. Hovering any hero text or the Rebuild label triggers single-letter scrambling: individual characters convert to random symbols that flicker while hovered and return to their original letter upon cursor departure. Pointer interaction operates at the single-letter level rather than whole words or sentences. Text dimensions, line wrapping, and accessibility remain unchanged. This behavior lives in `src/text-scramble.ts` and its shared stylesheet. The original sentences remain available to screen readers while the visible symbols change.

## Hero implementation

Edit `index.html`, `src/hero.css`, `src/hero.ts`, `src/binary-particles.ts`, and `src/binary-face.ts`. The reference was transcribed during authoring into a sparse character layout and gray ink values in TypeScript. The renderer calls `fillText` with only `0` or `1`. The homepage has no image tags, image decoding, textures, `drawImage`, image fallback, external font, or image asset dependencies. The previous portrait PNG has been removed.

Desktop uses 2,146 characters; mobile uses a coarser layout with larger characters for legibility. Rendering stops after the animation settles, resumes for pointer interaction, and pauses in hidden tabs. Every page load and reload plays the full entrance, as does Rebuild. This explicitly requested entrance also runs with reduced motion enabled; the explicitly requested pointer repulsion is also always enabled. A 115-unit radial force pushes nearby characters away; damped springs restore their precise positions after pointer exit, cancellation, or window blur.

Validation: TypeScript and production build pass. The actual renderer was exercised with a native Canvas implementation: literal character output, intermediate fall frames, final settlement, idle frame shutdown, pointer displacement and exact restoration, repeated rebuilds, page-load replay, explicit replay, and mobile density all passed. Rendered desktop, mobile, and mid-animation frames were visually inspected. Desktop and mobile browser layouts have been checked; physical-device performance remains unmeasured.

The hero’s **Explore projects** link opens the dedicated `/projects/` street. The old homepage project disclosures are no longer mounted; `/main/` redirects to the new street.

## Develop

Run `npm install`, then `npm run dev`. Build with `npm run build`; preview with `npm run preview`. Vite outputs static pages to `dist`. The build generates the project pages at `main/<slug>/index.html` from `scripts/pages.mjs`, `src/collection.js` and `src/project-seed.js`; edit those sources instead of the generated HTML. `scripts/pages.mjs` owns the staging — which instruments a project gets, how its object is presented, and the scroll copy that describes it.

## Projects after hours

The street at `/projects/` features billboards for Sarkar, Solstice, Maison Rostand, and LabVerse. Choose a billboard with the project picker, previous and next buttons, arrow keys, or a horizontal swipe. **Step inside** opens the selected destination in the same tab. A second tap on the selected billboard also opens it. Sarkar uses its local exhibit. The other three destinations come from `liveProjectUrls` in `src/collection.js`.

**Street view** or Escape returns to the overview. A URL fragment such as `/projects/#sarkar` selects a project on arrival. Project selection uses the original 1.15-second ease-in/ease-out camera flight. The motion control pauses the walkers, traffic, rainfall, and camera travel together. Reduced motion starts the street paused and frames each selection immediately.

The scene loads separately from the homepage. The poster and project picker remain usable if WebGL fails. The Blender source lives in `../output/night-street/`. Runtime lighting and framing are in `src/street-scene.ts`. Surface finishes, shop glazing, and wet pavement are in `src/street-materials.ts`.

## The Exhibit

A project page is an object under a lamp (`src/exhibit.css`, `src/exhibit.ts`). The stage pins for the height of the writing; scroll walks you around the object while the notes travel up beside it. One scroll position drives everything: `--p` for the lamp and the dock's indicator, a `portfolio-pose` event for the object, and `data-current` for the note you are reading. Progress is measured against the track, so it is 0 while the title still owns the screen; which note is current is measured from the notes themselves, which stays correct in both the pinned desktop layout and the stacked mobile one.

Each project has one signature move, read as an absolute pose so it composes with the dial rather than fighting it: Sarkar turns and lifts its cap past halfway; Solstice scrubs all fifty frames of the rendered walkthrough; LabVerse turns and dollies closer; Namarupa's phone rises. Maison Rostand is the exception and gets `data-mode="panel"`: its real menu is an `<iframe>`, which cannot be scroll-driven, so it gets no fake pin and the notes run below in normal flow.

The instruments replace the old pill buttons and are real controls, each one reading the object as well as writing to it — a turn driven by scroll moves the dial's mark, a cap lifted by scroll raises the lever's handle. The scene reports back on `portfolio-state`; the controls send changes out on `portfolio-turn`, `portfolio-cap` and `portfolio-frame`. **Scrolling reclaims authority**: a lever or strip override persists until the next scroll, which clears it. See `src/instruments.ts`.

The villa sequence uses two `<img>` elements taking turns, so a frame is only shown after it has decoded (`src/frames.ts`). The loader warms the HTTP cache rather than holding decoded bitmaps — every fifth frame first so a coarse scrub works within a second, then the frames between. Whatever you are looking at jumps the queue.

Under `prefers-reduced-motion` there is no pin and no iris: the object sits at its rest pose and the notes are plain flow. On narrow screens the pin is replaced by a shorter sticky band above the notes.

## Assets and configuration

Original project folders remain untouched. Copied assets are in `public/assets`; the adapted supplied menu is in `public/menu-preview`. The villa preserves the source geometry and PBR maps, with 1024px textures and Draco compression. Real-time browser lighting differs from the original offline render; the detail page also shows original renders.

`src/profile.ts` contains the optional business email, live project URLs and future iPhone image paths. Empty contact and live URL fields hide their links. See `ASSETS_NEEDED.md` for outstanding inputs. Public models and images are already processed, so normal builds do not require Blender or Python. `profile.phoneImages` is deliberately empty, so Namarupa's five `app-*.webp` presentation screens appear as a reel in the notes column rather than being mapped onto the phone model.

This portfolio presents independent projects without invented client commissions, launches or performance metrics. Browser checks cover desktop and mobile layouts; physical-device performance remains unmeasured.

## Validation

TypeScript and the production build pass. Browser checks cover all four camera views, desktop and mobile framing, keyboard navigation, swipe wrapping, billboard selection, the Step inside links, detail-page return navigation, the hero Projects link, and per-letter hover symbols with restoration. Pedestrians, traffic, and rain share one pausable animation clock.
