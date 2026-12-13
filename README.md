# Dennis Johnson — Portfolio

A one-page portfolio built as one journey. Your photo sits inside a spiral of project prints; scrolling dolly-zooms the camera, flies it through the opening spiral and the words “Selected work”, then glides past five featured projects, each with its name in giant type behind it. Below that: every project in a filterable grid with a case study each, experience, craft, about, and a line that zooms through the letter “l” of *held* into a dark contact screen.

Plain HTML, CSS and JavaScript. No build step, no paid tools, no accounts besides GitHub.

- **3D:** [Three.js](https://threejs.org) (MIT), in `vendor/`
- **Type:** [Mona Sans](https://github.com/github/mona-sans) (SIL Open Font License), in `fonts/`

## Change the content

Everything you read on the site lives in **`js/content.js`**: the intro line, contact details, links, projects, crafts, About text, experience and toolbox. Edit it, save, refresh.

### Add or change a project

1. Put screenshots in `assets/shots/` as `.webp`. A phone screenshot 720 px wide stays sharp on every screen.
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
  shots: [['myapp-1', 'Home'], ['myapp-2', 'Checkout'], 'myapp-3'],   // a caption is optional
},
```

The cover is drawn automatically from the screenshots you list in `cover.shots` (1–3 phones, or `layout: 'panels'` for store panels). Use names without the extension.

Twelve projects suit the spiral best, but any number works.

### Swap your photo or résumé

- Photos: `assets/img/dennis-hero.webp` is the print in the hero spiral (head and shoulders, 4:5); `assets/img/dennis.webp` is the award photo in About.
- Résumé: replace `assets/Dennis_Johnson_Resume.pdf`.
- Social preview image: `assets/img/og.jpg` (1200 × 630).

## Run it on your Mac

From this folder:

```bash
python3 tools/serve.py
```

Then open http://localhost:5173. (Opening `index.html` directly from Finder won’t work: browsers block the scripts it loads from a `file://` page.)

### After changing a project’s cover or screenshots

Covers are pre-drawn into `assets/covers/` so the site loads fast. With the server above running, open
http://localhost:5173/tools/covers.html in Chrome, Brave or Edge: it redraws every cover and saves them.
If you forget, nothing breaks; the site simply draws any out-of-date cover itself on load.

Replaced a screenshot but kept its file name? Raise `SHOTS_VERSION` (and `COVER_VERSION`) in `js/covers.js`
by one, then run the cover builder, so visitors get the new image straight away instead of a cached one.

## Publish (free, GitHub Pages)

The site is published from the GitHub repository **DennisJohnsonDev/DennisJohnsonDev.github.io** to **https://dennisjohnsondev.github.io**.

After editing, publish your changes:

```bash
git add -A
git commit -m "Update portfolio"
git push
```

GitHub rebuilds the site in about a minute. Browsers may keep the old version for up to 10 minutes; a hard refresh (⌘⇧R) shows the new one.

## Speed

- Covers are saved as images (see above), so nothing heavy is drawn while the page loads.
- A service worker (`sw.js`) keeps images, fonts and Three.js on the visitor’s device, so repeat visits open almost instantly; pages and scripts still come fresh from the network. It is switched off on `localhost`, so your local edits always show. If you ever need everyone to drop their cached files, change `VERSION` in `sw.js`.

## Accessibility

- Native scrolling (no scroll hijacking), a skip link, landmarks and one heading outline.
- Every project is a real link: `#/work/allevents` opens its case study, and the browser’s Back button closes it.
- Keyboard: everything is reachable with Tab; Esc closes a case study or the mobile menu; focus returns to where you were.
- Motion follows the system’s **Reduce motion** setting: with it on, the journey becomes a calm, normal page (same content, no camera flight, no zoom). Nothing animates on its own for more than about 5 seconds; everything else moves only as you scroll.
- In the fly-through, tabbing to a featured project’s “View case study” flies the camera to it.
- Text meets WCAG AA contrast; the 3D canvas is decorative and hidden from screen readers.

To add a filter group, give projects a `group` (for example `'Open source'`). To put a project in the 3D fly-through, give it `featured: true` (five works best).

## Notes

- Works without WebGL too: everything except the spiral stays the same.
- The AE Pass screenshot has its QR code blurred on purpose.
- Event photos inside the AllEvents screenshots are from Unsplash (free to use under the Unsplash License).
- The organizer app’s screens come from its public App Store listing; all other screens were captured from your own builds and repositories.
