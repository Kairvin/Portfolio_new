import {writeFileSync, mkdirSync} from 'node:fs';
import {projects} from '../src/project-seed.js';
import {collection, projectPath} from '../src/collection.js';

/* Generates the Exhibit pages at main/<slug>/index.html, plus the legacy
   redirects. Copy lives in src/project-seed.js and src/collection.js; this file
   owns only the staging — which instruments a project gets, how its object is
   presented, and the scroll copy that describes it. */

const head = (title, description) => `<!doctype html>
<html lang="en"><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#050505">
<title>${title} — Kairvin</title><meta name="description" content="${description}">
<link rel="preload" href="/assets/display.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="/assets/sans.woff2" as="font" type="font/woff2" crossorigin>
<script>var r=document.documentElement;r.dataset.arrive='1';setTimeout(function(){r.removeAttribute('data-arrive')},2500)</script>
<script type="module" src="/src/main.ts"></script></head>
`;

const dial = label => `<div class="instrument"><div class="dial" data-dial role="slider" tabindex="0" aria-label="${label}" aria-valuemin="0" aria-valuemax="359" aria-valuenow="0" aria-valuetext="0 degrees"><span class="dial-mark" aria-hidden="true"></span></div><p class="instrument-label">Turn<span class="instrument-value" data-dial-value>0°</span></p></div>`;

const lever = `<div class="instrument"><div class="lever" data-lever role="switch" tabindex="0" aria-checked="false" aria-label="Lift the cap"><span class="lever-fill" aria-hidden="true"></span><span class="lever-handle" aria-hidden="true"></span></div><p class="instrument-label">Cap<span class="instrument-value" data-lever-value>Closed</span></p></div>`;

const strip = `<div class="instrument"><div class="strip" data-strip><span class="strip-ticks" aria-hidden="true"></span><span class="strip-thumb" aria-hidden="true"></span><input id="walkthrough" type="range" min="0" max="49" step="1" value="0"></div><p class="instrument-label"><label for="walkthrough">Walkthrough</label><span class="instrument-value" data-strip-value>Frame 1 of 50</span></p></div>`;

const reel = `<div class="reel" role="group" aria-label="App presentation screens">${[1, 2, 3, 4, 5]
  .map(n => `<button type="button" data-screen="${n - 1}" aria-pressed="${n === 1}"><img src="/assets/app-${n}.webp" alt="Namarupa app presentation screen ${n}" loading="lazy"></button>`)
  .join('')}</div>`;

/* Per-project staging. `notes` replaces the seed's third block, which described
   the old pill controls; the interaction it names is now scroll plus a dock. */
const staging = {
  sarkar: {
    dock: dial('Turn the bottle') + lever,
    alt: 'The Sarkar bottle, reconstructed in 3D',
    notes: ['Handling it', 'Keep scrolling and the bottle turns under the lamp; past halfway the cap lifts away. The dial and the lever take over whenever you want to hold one angle and look.'],
  },
  solstice: {
    dock: strip,
    alt: 'Rendered walkthrough of the Solstice residence',
    notes: ['Walking through', 'Scroll to travel from the poolside into the rooms. The strip below marks every frame of the walkthrough, so you can stop anywhere along it. This portfolio uses a lighter selection of the original rendered sequence.'],
  },
  labverse: {
    dock: dial('Turn the microscope'),
    alt: 'A stereo microscope from the LabVerse equipment library',
    notes: ['Handling it', 'Scrolling turns the stereo microscope and draws the camera in close. The dial gives you the angle directly. This is an actual equipment asset from the project, one window into the larger lab.'],
  },
  namarupa: {
    dock: dial('Turn the phone'),
    alt: 'The Namarupa app icon on a phone',
    notes: ['The screens', 'The phone rises as you scroll. These are the project’s own presentation screens: the lit one changes as you read, or pick any of them.'],
    extra: reel,
  },
  rouge: {
    mode: 'panel',
    notes: ['The experience', 'Explore the supplied Maison Rostand menu above. Turn pages by dragging their edges or using the arrows, zoom into a spread, and move the magnifying glass over the details.'],
  },
};

/* The next project's own artwork lights the door. Namarupa's collection image is
   a square app icon, which reads as a flat wash at full bleed, so the door uses
   a real screen instead. */
const doorArt = {namarupa: 'app-1.webp'};

const stage = (id, p, set) => {
  if (set.mode === 'panel') {
    return `<div class="menu-panel"><iframe src="/menu-preview/index.html" title="Maison Rostand interactive restaurant menu" loading="lazy"></iframe></div><p class="menu-caption"><span>The menu page from the supplied project</span><a href="/menu-preview/index.html" target="_blank" rel="noopener">Open full screen <span aria-hidden="true">↗</span></a></p>`;
  }
  if (id === 'solstice') {
    // Frame 00 is both the first frame and the poster, so there is nothing to
    // swap out once the sequence loads.
    return `<div class="vitrine" data-frames="/assets/villa/" data-frame-count="50"><img class="frame" src="/assets/villa/00.jpg" alt="${set.alt}"></div>`;
  }
  return `<div class="vitrine" data-scene="${id}"><img class="poster" src="/assets/${p.image}" alt="${set.alt}"></div>`;
};

mkdirSync('main', {recursive: true});
writeFileSync('main/index.html', '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="refresh" content="0;url=/projects/"><title>Projects — Kairvin</title></head><body><a href="/projects/">Explore projects</a></body></html>');

for (let i = 0; i < collection.length; i++) {
  const entry = collection[i];
  const p = structuredClone(projects.find(x => x.id === entry.id));
  const id = p.id;
  p.title = entry.title;
  p.image = entry.image;

  if (id === 'rouge') {
    p.category = 'An independent restaurant menu concept';
    p.lead = 'A menu designed to be explored, one page at a time.';
    p.blocks = [
      ['The idea', 'Bring the intimacy of a printed restaurant menu to the screen, with illustrated courses and the feeling of turning a page.'],
      ['The work', 'The menu brings together illustrated spreads, a page-curl interaction, responsive presentation, zoom, and a draggable magnifier. This is the actual menu page from the supplied project.'],
      ['Project context', 'Independent restaurant menu design concept. Names, locations, courses and prices form part of the presentation; this is not a reservation service.'],
    ];
  }
  if (id === 'namarupa') {
    p.blocks[3] = ['Project context', 'An independent mobile app project exploring how design can support a consistent personal practice.'];
  }

  const set = staging[id];
  const mode = set.mode || 'vitrine';
  // The interaction note replaces the seed's third block in a vitrine, where
  // that block described the retired pill controls. In a panel it is added
  // second instead: you read it right under the menu you have been handed.
  if (mode === 'panel') p.blocks.splice(1, 0, set.notes);
  else p.blocks.splice(2, 1, set.notes);

  const notes = p.blocks.map(([title, text], index) => `<li class="note"${index === 0 ? ' data-current' : ''}><span class="note-mark" aria-hidden="true"></span><h2>${title}</h2><p>${text}</p>${set.extra && title === set.notes[0] ? set.extra : ''}</li>`).join('');

  const next = collection[(i + 1) % collection.length];
  const art = doorArt[next.id] || next.image;

  const html = `${head(p.title, p.lead)}<body data-project="${id}">
<a class="skip" href="#notes">Skip to the project notes</a>
<main class="exhibit" id="project-content" data-mode="${mode}" data-project="${id}">
<div class="exhibit-rail"><a class="rail-back" href="/projects/"><i aria-hidden="true">←</i> The street</a><a class="rail-brand" href="/" aria-label="Kairvin, home">kairvin<span aria-hidden="true">•</span></a><p class="rail-now">${p.title}</p><a class="rail-live" data-live hidden target="_blank" rel="noopener noreferrer">Live site <span aria-hidden="true">↗</span></a></div>
<div class="exhibit-track">
<section class="stage" aria-label="${p.title}, interactive preview"><div class="stage-lamp" aria-hidden="true"></div><div class="stage-heading"><h1 class="stage-title">${p.title}</h1><p class="stage-lead">${p.lead}</p></div>${stage(id, p, set)}${set.dock ? `<div class="dock">${set.dock}</div>` : ''}</section>
<div class="exhibit-notes" id="notes"><p class="notes-category">${p.category}</p><ol>${notes}</ol></div>
</div>
<section class="door"><div class="door-art" aria-hidden="true"><img src="/assets/${art}" alt="" loading="lazy"></div><a class="door-next" href="${projectPath(next.id)}"><span class="door-invite">Keep walking</span><h2>${next.title}</h2><span class="door-kind">${next.kind}</span></a><a class="door-back" href="/projects/"><i aria-hidden="true">←</i> Back to the street</a></section>
</main>
<footer class="exhibit-foot"><span>A collection of ideas, made real.</span><span>Independent design &amp; creative development</span></footer>
</body></html>
`;

  mkdirSync(`main/${entry.slug}`, {recursive: true});
  writeFileSync(`main/${entry.slug}/index.html`, html);
}

// Keep previously shared project links useful; experiments are held outside the collection.
const old = ['sarkar', 'solstice', 'rouge', 'namarupa', 'labverse', 'virat', 'meadow', 'landings', 'winter'];
for (const id of old) {
  const dest = collection.some(p => p.id === id) ? projectPath(id) : '/';
  mkdirSync(`work/${id}`, {recursive: true});
  writeFileSync(`work/${id}/index.html`, `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="refresh" content="0;url=${dest}"><meta name="robots" content="noindex"><title>Returning to the collection — Kairvin</title></head><body style="background:#050505;color:#eee;font:18px Arial;padding:10vw"><a href="${dest}" style="color:inherit">Continue to the project</a></body></html>`);
}
