# Dennis Johnson — Portfolio

A one-page portfolio: your work spins past in a 3D spiral, a glossy black liquid follows the cursor, a dark room holds your craft, the page dives into the letter “l” of *held*, and the close returns the first screen in negative.

Plain HTML, CSS and JavaScript. No build step, no paid tools, no accounts besides GitHub.

- **3D:** [Three.js](https://threejs.org) (MIT), in `vendor/`
- **Smooth scroll:** [Lenis](https://lenis.darkroom.engineering) (MIT), in `vendor/`
- **Type:** [Mona Sans](https://github.com/github/mona-sans) (SIL Open Font License), in `fonts/`

## Change the content

Everything you read on the site lives in **`js/content.js`**: the intro line, contact details, links, projects, crafts, About text, experience and toolbox. Edit it, save, refresh.

### Add or change a project

1. Put screenshots in `assets/shots/` as `.webp` (or `.png`/`.jpg`, then use that file’s name). A phone screenshot about 640 px wide is plenty.
2. Add an entry to `projects` in `js/content.js`:

```js
{
  id: 'myapp',
  name: 'My App',
  type: 'Consumer app · iOS & Android',
  year: '2027',
  shape: 'wide',                       // 'wide' or 'square'
  role: 'Software Engineer — Flutter',
  summary: 'One or two sentences.',
  points: ['What you did.', 'What changed because of it.'],
  stack: ['Flutter', 'Riverpod'],
  links: [{ label: 'App Store', href: 'https://…' }],
  cover: { layout: 'phones', shots: ['myapp-1', 'myapp-2'], accent: 'yellow' },
  shots: ['myapp-1', 'myapp-2', 'myapp-3'],
},
```

The cover is drawn automatically from the screenshots you list in `cover.shots` (1–3 phones, or `layout: 'panels'` for store panels). Use names without the extension when the file is `.webp`.

Twelve projects suit the spiral best, but any number works.

### Swap your photo or résumé

- Photo: replace `assets/img/dennis.webp` (portrait, about 960 × 1200).
- Résumé: replace `assets/Dennis_Johnson_Resume.pdf`.
- Social preview image: `assets/img/og.jpg` (1200 × 630).

## Run it on your Mac

From this folder:

```bash
python3 -m http.server 5173
```

Then open http://localhost:5173. (Opening `index.html` directly from Finder won’t work: browsers block the scripts it loads from a `file://` page.)

## Publish (free, GitHub Pages)

The site is published from the GitHub repository **DennisJohnsonDev/DennisJohnsonDev.github.io** to **https://dennisjohnsondev.github.io**.

After editing, publish your changes:

```bash
git add -A
git commit -m "Update portfolio"
git push
```

GitHub rebuilds the site in about a minute. Browsers may keep the old version for up to 10 minutes; a hard refresh (⌘⇧R) shows the new one.

## Notes

- Works without WebGL too: the page falls back to a flat grid of covers.
- Respects “Reduce motion” in system settings: no smooth-scroll easing, no zoom, a quieter liquid.
- The AE Pass screenshot has its QR code and booking ID blurred on purpose.
- The organizer app’s screens come from its public App Store listing; all other screens were captured from your own builds and repositories.
