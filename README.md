# Kairvin — Objects into experiences

Black and blood-red portfolio with five featured project chapters, nine static project pages, interactive 3D previews, responsive layouts and reduced-motion support.

## Edit your details

`src/profile.ts` contains the public email and Vercel project URLs. Keep unavailable fields empty; no broken live-project button is displayed. `src/project-seed.js` contains descriptions and project context. Confirm the contribution copy, name and biography before public release.

## Develop

Run `npm install`, then `npm run dev`. Build with `npm run build`; preview the result using `npm run preview`. Vite outputs static pages to `dist`. Do not hand-edit the generated project pages or dist output.

## Assets and scope

The bottle, stereo microscope, botanical model, villa frame sequence, app presentation screens, dish artwork and portrait images come from the supplied local projects. The hero villa is a simplified architectural miniature. The menu, plinth and phone frame are procedural Three.js objects. The lab preview is equipment inspection, not the full laboratory app. The original projects remain untouched.

The asset preparation script requires Pillow and optimises the copied microscope textures and image previews. Do not repeatedly recompress the source model; restore the original copy first when re-running. Public models and images are provided preprocessed, so normal builds do not require Python.

## Accessibility and fallbacks

Native scrolling, focusable project links, a persistent motion preference, responsive stacked mobile chapters, explicit mobile interaction activation, image fallbacks, and keyboard preview controls. The homepage selected projects and all detail-page copy are static HTML. Full project deployments are opened externally when supplied URLs are set.

## Launch checklist

- Set business email and project URLs in `src/profile.ts`.
- Confirm public name, biography, project roles, statuses and asset credits.
- Verify full live demos and any desired user-journey recordings after links are supplied.
- Review on real mobile hardware; browser viewport checks cannot validate every device or its performance.

Private review delivery is separate from public launch. This version makes no claims about commissioned clients, app-store availability, user numbers or measured commercial outcomes.
