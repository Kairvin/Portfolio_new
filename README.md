# Kairvin — Objects into experiences

A static portfolio built from the owner's existing projects, with a real-time 3D object collection, scroll-linked project chapters, and accessible project dialogs.

## Run

Serve `dist/` with a local HTTP server. For example: `python3 -m http.server 4317 --bind 127.0.0.1 --directory dist`.

No build step or external runtime CDN is required. Three.js and its necessary loaders are vendored with their license. The site uses native JavaScript modules and an import map.

## Content

- `dist/projects.js`: descriptions, project context, public email, and verified project URLs.
- `dist/app.js`: project views, scroll sequence, controls, and navigation.
- `dist/scene.js`: the 3D collection and focused object previews.
- `dist/style.css`: responsive layout, typography, and motion preferences.

The working name is Kairvin. Public email and external project URLs have intentionally not been invented. Add them to `profile` in `dist/projects.js`. Contact currently explains that details are pending. The initial deployment is a private review version.

## Previews

Sarkar uses its actual GLB, including a separable cap. Solstice uses a 50-frame, resized selection from the original 350-frame rendered sequence. Namarupa shows five supplied presentation screens. ROUGE uses original dish artwork. LabVerse uses its analytical balance model. The meadow uses its botanical GLB. The Earth preview uses the original Earth texture. These are focused portfolio previews, not deployments of the complete underlying apps.

## Provenance

Assets are copied from the project directories the owner supplied in this task. Full original projects remain untouched. Source models, fonts, imagery, brand references and concept status retain their original ownership and licensing. The site explicitly identifies independent branded concepts and makes no claim to commissions, endorsements, user counts or measured commercial results.

## Validation scope

JavaScript syntax, local asset/import paths, walkthrough frame inventory and a non-browser DOM interaction check. Real WebGL rendering and browser visual/interaction QA require a browser review. Motion preferences, touch controls, semantic buttons, native dialog focus containment, close-on-Escape and image fallbacks are implemented.
