import { site } from './content.js';
import { shotSrc, loadImage, drawCoverVariant, coverKey, coverFile } from './covers.js';
import { Liquid } from './liquid.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const pad = (n) => String(n).padStart(2, '0');

// a refresh starts at the top (see the head of index.html); a link to a section still lands there
scrollTo(0, 0);

const root = document.documentElement;
const P = site.projects;
const N = P.length;
const F = P.map((p, k) => ({ p, k })).filter((x) => x.p.featured);
const finePointer = matchMedia('(pointer: fine)').matches;

/* ───────── motion follows the system setting (no switch on the page) ───────── */
const reduceQuery = matchMedia('(prefers-reduced-motion: reduce)');
let motion = !reduceQuery.matches;
const applyMotion = () => {
  motion = !reduceQuery.matches;
  root.classList.toggle('motion-off', !motion);
};
reduceQuery.addEventListener?.('change', () => { applyMotion(); dispatchEvent(new Event('resize')); });

/* ───────── helpers ───────── */
function h(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) if (kid != null && kid !== false) e.append(kid.nodeType ? kid : document.createTextNode(kid));
  return e;
}
const ext = (href) => (/^https?:/.test(href) ? { target: '_blank', rel: 'noopener' } : {});
const newTab = (href) => (/^https?:/.test(href) ? h('span', { class: 'sr-only' }, ' (opens in a new tab)') : null);

/* ───────── build the page from content.js ───────── */
const coverURLs = [];

function buildStatic() {
  const fullName = `${site.name.first} ${site.name.last}`;
  // the greeting arrives letter by letter
  const hello = $('#heroHello');
  [...site.greeting].forEach((ch, i) => hello.append(h('span', { class: 'char', style: `--i:${i}` }, ch === ' ' ? ' ' : ch)));
  $('#heroTitle').append(h('span', { class: 'sr-only' }, `${site.greeting.replace('’', "'")} ${fullName}, ${site.role.replace(' — ', ', ')}. `),
    ...site.headline.split(' ').flatMap((w, i) => [h('span', { class: 'word', style: `--i:${i}` }, h('span', {}, w)), ' ']));
  $('#heroLead').textContent = site.lead;
  $('#heroNotes').append(...(site.notes || []).map((n) => h('li', {}, n)));
  $('#heroFacts').append(...site.facts.map((f) => h('div', {}, h('dt', {}, f.value), h('dd', {}, f.label))));

  const a = site.about;
  $('#stats').append(...a.stats.map((s) => h('li', { class: 'stat line-in' }, h('strong', {}, h('span', {}, s.value)), h('span', { class: 'stat__label' }, s.label))));
  $('#timeline').append(...a.experience.map((x) => h('li', { class: 'tl line-in' },
    h('p', { class: 'tl__when' }, x.when),
    h('div', { class: 'tl__body' },
      h('h3', { class: 'tl__what' }, x.what),
      h('p', { class: 'tl__where' }, x.where),
      x.points && x.points.length ? h('ul', { class: 'tl__points' }, x.points.map((t) => h('li', {}, t))) : null))));

  $('#crafts').append(...site.crafts.map((c, i) => h('li', { class: 'craft__item line-in' },
    h('span', { class: 'craft__num', 'aria-hidden': 'true' }, pad(i + 1)),
    h('h3', { class: 'craft__name' }, c.name),
    h('p', { class: 'craft__line' }, c.line))));
  $('#tools').append(...a.toolbox.flatMap((t) => [h('dt', {}, t.group), h('dd', {}, t.items)]));

  $('#aboutTitle').textContent = a.title || '';
  const img = $('#aboutImg');
  img.src = a.photo.src;
  img.alt = a.photo.alt;
  $('#aboutCaption').append(h('strong', {}, a.award.title), ' ', a.award.detail);
  $('#aboutText').append(h('p', { class: 'about__lead reveal' }, a.lead), ...a.paragraphs.map((t) => h('p', { class: 'reveal' }, t)));

  // the zoom line
  const held = $('#heldText');
  site.held.forEach((line) => {
    const m = line.match(/^(.*)\[(.)\](.*)$/);
    held.append(h('span', { class: 'held__line' }, m ? [m[1], h('span', { class: 'held__target' }, m[2]), m[3]] : line));
  });
  $('#held').setAttribute('aria-label', site.held.join(' ').replace(/[[\]]/g, ''));

  $('#contactTitle').textContent = site.close.line;
  $('#contactNote').textContent = site.close.note || '';
  const em = $('#contactEmail');
  em.href = `mailto:${site.email}`;
  em.textContent = site.email;
  const links = [
    { label: 'Phone', value: site.phone.label, href: site.phone.href },
    { label: 'WhatsApp', value: 'Message me', href: site.whatsapp },
    ...site.links,
  ];
  $('#contactLinks').append(...links.map((l) => h('li', {}, h('a', { href: l.href, ...ext(l.href), ...(l.href.endsWith('.pdf') ? { download: '' } : {}) },
    h('span', { class: 'cl__label' }, l.label), h('span', { class: 'cl__value' }, l.value || l.href), newTab(l.href)))));
  $('#footerText').textContent = `© ${new Date().getFullYear()} ${fullName} · ${site.location}`;
}

function buildFeatures() {
  const list = $('#featureList');
  F.forEach(({ p, k }, i) => {
    list.append(h('li', { class: `feature ${i % 2 === 0 ? 'feature--left' : 'feature--right'}`, 'data-i': i },
      h('img', { class: 'feature__cover', src: coverURLs[k], alt: '', width: 1024, height: 768, loading: 'lazy' }),
      h('div', { class: 'feature__body' },
        h('div', { class: 'feature__text blend' },
          h('p', { class: 'feature__idx' }, `${pad(i + 1)} / ${pad(F.length)} · ${p.year}`),
          h('h3', { class: 'feature__name' }, p.name),
          h('p', { class: 'feature__type' }, p.type),
          h('p', { class: 'feature__summary' }, p.summary)),
        h('div', { class: 'feature__actions' },
          h('a', { class: 'pill pill--solid feature__link', href: `#/work/${p.id}`, 'data-k': k, 'data-i': i }, 'View case study', h('span', { class: 'sr-only' }, `: ${p.name}`), h('span', { 'aria-hidden': 'true' }, ' →'))))));
  });
  $('#featureRail').append(...F.map((x, i) => h('span', { class: 'rail__tick', 'data-i': i }, h('em', {}, pad(i + 1)))));
}

function buildWork() {
  const groups = ['All', ...new Set(P.map((p) => p.group).filter(Boolean))];
  const filters = $('#filters');
  groups.forEach((g, i) => {
    const count = g === 'All' ? N : P.filter((p) => p.group === g).length;
    filters.append(h('button', { type: 'button', class: 'chip', 'aria-pressed': String(i === 0), 'data-group': g }, g, h('span', { class: 'chip__count' }, String(count))));
  });
  filters.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-group]');
    if (!b || b.getAttribute('aria-pressed') === 'true') return;
    $$('button', filters).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    const g = b.dataset.group;
    const apply = () => {
      let shown = 0;
      $$('.card', grid).forEach((c) => {
        const on = g === 'All' || c.dataset.group === g;
        c.hidden = !on;
        if (on) shown++;
      });
      layoutWork();
      $('#filterStatus').textContent = `Showing ${shown} project${shown === 1 ? '' : 's'}${g === 'All' ? '' : ` from ${g}`}.`;
    };
    if (!motion) { apply(); return; }
    // the prints on the table fade out together, then the new set is laid down like the first time
    clearTimeout(swapTimer);
    grid.classList.add('is-leaving');
    swapTimer = setTimeout(() => {
      grid.classList.add('is-resetting');
      $$('.card', grid).forEach((c) => c.classList.remove('is-in'));
      apply();
      void grid.offsetHeight;
      grid.classList.remove('is-resetting', 'is-leaving');
      revealCards($$('.card:not([hidden])', grid));
    }, 200);
  });

  const grid = $('#grid');
  let swapTimer = 0, fitTimer = 0, lastCols = 0;
  const cols = () => getComputedStyle(grid).gridTemplateColumns.split(' ').length;
  // one wide card leads only when that makes every row complete (all 12 in 3 or 2 columns need none)
  function layoutWork() {
    const vis = $$('.card:not([hidden])', grid), c = cols();
    lastCols = c;
    vis.forEach((el, i) => el.classList.toggle('card--feature', i === 0 && c > 1 && vis.length > 1 && (vis.length + 1) % c === 0));
  }
  addEventListener('resize', () => {
    clearTimeout(fitTimer);
    fitTimer = setTimeout(() => { if (cols() !== lastCols) layoutWork(); }, 150);
  });

  P.forEach((p, k) => {
    grid.append(h('li', { class: 'card', 'data-group': p.group || '' },
      h('div', { class: 'card__media' }, h('span', { class: 'card__frame' }, h('img', { src: coverURLs[k], alt: '', width: 1024, height: 768, decoding: 'async' }))),
      h('div', { class: 'card__body' },
        h('p', { class: 'card__meta' }, `${p.type} · ${p.year}`),
        h('h3', { class: 'card__title' }, h('a', { class: 'card__link', href: `#/work/${p.id}`, 'data-k': k }, p.name)),
        h('p', { class: 'card__summary' }, p.summary),
        h('ul', { class: 'card__tags', 'aria-label': 'Stack' }, (p.stack || []).slice(0, 4).map((t) => h('li', {}, t))),
        h('span', { class: 'card__cta', 'aria-hidden': 'true' }, 'Read case study →'))));
  });
  layoutWork();

  const track = $('#floorTrack');
  const imgs = coverURLs.map((u) => h('img', { src: u, alt: '' }));
  track.append(...imgs, ...imgs.map((i) => i.cloneNode()));
}

/* ───────── case studies: real URLs (#/work/<id>), the back button closes them ───────── */
const dlg = () => $('#project');
let current = -1;
let pushedRoute = false;

function fillProject(k) {
  const p = P[k];
  current = k;
  $('#pIdx').textContent = `${pad(k + 1)} / ${pad(N)}`;
  $('#pTitle').textContent = p.name;
  $('#pMeta').textContent = `${p.type} · ${p.year}`;
  $('#pRole').textContent = p.role || '';
  $('#pSummary').textContent = p.summary;
  $('#pPoints').replaceChildren(...(p.points || []).map((t) => h('li', {}, t)));
  $('#pStack').replaceChildren(...(p.stack || []).map((t) => h('li', {}, t)));
  $('#pLinks').replaceChildren(...(p.links || []).map((l) => h('a', { class: 'pill', href: l.href, ...ext(l.href) }, l.label, h('span', { 'aria-hidden': 'true' }, ' ↗'), newTab(l.href))));
  $('#pNote').textContent = p.note || '';
  $('#pCover').src = coverURLs[k] || '';
  // a shot is 'name' or ['name', 'caption']
  const shots = (p.shots || []).map((s) => (Array.isArray(s) ? s : [s, '']));
  $('#pGallery').replaceChildren(...shots.map(([s, cap], i) => h('figure', { class: `shot ${/^(org|wulflex|scribe)/.test(s) ? 'shot--panel' : /^xmas-(home|end)/.test(s) ? 'shot--wide' : ''}` },
    h('img', { src: shotSrc(s), alt: cap ? `${p.name}: ${cap}` : `${p.name}, screen ${i + 1} of ${shots.length}`, loading: 'lazy', decoding: 'async' }),
    cap ? h('figcaption', {}, cap) : null)));
  $('#pGalleryWrap').hidden = !shots.length;
  const nk = (k + 1) % N;
  $('#pNextName').textContent = P[nk].name;
  $('#pNextBig').href = `#/work/${P[nk].id}`;
  document.title = `${p.name} — Dennis Johnson`;
}

/* a print flying between the grid and the case study. It is laid out where it lands and transformed back
   to where it starts, so only transforms animate. Its window is counter-scaled so the white border keeps
   its true width at both ends, and the picture keeps its zoom and drift from the card. */
const padOf = (el) => parseFloat(getComputedStyle(el).paddingLeft) || 0;
const picTransform = (img) => { const t = getComputedStyle(img).transform; return t && t !== 'none' ? new DOMMatrix(t) : new DOMMatrix(); };
let landing = null; // ends a flight still in the air

function flyPrint({ a, pa, b, pb, src, picFrom = null, picTo = null, parent, duration, onEnd }) {
  landing?.();
  const pic = h('img', { src, alt: '' });
  const win = h('span', {}, pic);
  const ghost = h('div', { class: 'fly', 'aria-hidden': 'true' }, win);
  const sx = a.width / b.width, sy = a.height / b.height;
  const kx = ((a.width - 2 * pa) / a.width) / ((b.width - 2 * pb) / b.width);
  const ky = ((a.height - 2 * pa) / a.height) / ((b.height - 2 * pb) / b.height);
  const from = `translate(${(a.left - b.left).toFixed(1)}px, ${(a.top - b.top).toFixed(1)}px) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
  const winFrom = `scale(${kx.toFixed(4)}, ${ky.toFixed(4)})`;
  // the picture's transforms are given in screen pixels of their own end; bring the start into the landing frame
  const local = (m, ux, uy) => (m ? `translate(${(m.e / ux).toFixed(2)}px, ${(m.f / uy).toFixed(2)}px) scale(${m.a.toFixed(4)})` : 'none');
  const pFrom = local(picFrom, sx * kx, sy * ky), pTo = local(picTo, 1, 1);
  Object.assign(ghost.style, {
    left: `${b.left}px`, top: `${b.top}px`, width: `${b.width}px`, height: `${b.height}px`,
    padding: `${pb}px`, transform: from,
  });
  win.style.transform = winFrom;
  pic.style.transform = pFrom;
  parent.append(ghost);

  let done = false;
  const anims = [];
  const end = () => {
    if (done) return;
    done = true;
    if (landing === end) landing = null;
    onEnd();
    ghost.remove();
    anims.forEach((x) => x.cancel());
  };
  landing = end;
  const o = { duration, easing: 'cubic-bezier(0.2, 0.75, 0.1, 1)', fill: 'forwards' };
  const go = () => {
    if (done) return;
    anims.push(ghost.animate([{ transform: from }, { transform: 'none' }], o));
    anims.push(win.animate([{ transform: winFrom }, { transform: 'none' }], o));
    anims.push(pic.animate([{ transform: pFrom }, { transform: pTo }], o));
    setTimeout(end, duration + 900); // never left hanging if the page is hidden mid-flight
    return { landed: anims[0].finished };
  };
  // start once the flying copy can paint, so it never shows as an empty frame
  return { end, ready: (pic.decode ? pic.decode() : Promise.resolve()).catch(() => {}).then(go) };
}

// opening: the print lifts off its card and lands as the case study's cover, while the page fades in around it
function flyCover(fromImg) {
  const to = $('#pCover');
  const print = fromImg.closest('.card__media') || fromImg;
  const a = print.getBoundingClientRect();
  const b = to.getBoundingClientRect();
  if (!a.width || !a.height || !b.width || !b.height) return;
  to.style.opacity = '0';
  const f = flyPrint({
    a, pa: padOf(print), b, pb: padOf(to), src: fromImg.currentSrc || fromImg.src,
    picFrom: fromImg === print ? null : picTransform(fromImg), parent: dlg(), duration: 760,
    onEnd: () => { print.style.visibility = ''; to.style.opacity = ''; },
  });
  f.ready.then((flown) => {
    if (!flown) return;
    print.style.visibility = 'hidden'; // lifted off the grid, not copied
    // hand over only once the cover underneath is ready to show, so the swap is invisible
    flown.landed.then(() => to.decode?.()).catch(() => {}).then(f.end);
  });
}

// closing: the cover flies back into its card while the case study fades away. False when its card is not on screen.
function flyBack(k, close) {
  const card = document.querySelector(`.card__link[data-k="${k}"]`)?.closest('.card');
  const print = card?.querySelector('.card__media');
  const img = print?.querySelector('img');
  if (!img || card.hidden || !card.classList.contains('is-in')) return false;
  const to = $('#pCover');
  const a = to.getBoundingClientRect();
  const b = print.getBoundingClientRect();
  const on = (r) => r.width > 0 && r.bottom > 0 && r.top < VH;
  if (!on(a) || !on(b)) return false;
  const d = dlg();
  d.inert = true;
  d.classList.add('is-returning');
  to.style.opacity = '0';
  const f = flyPrint({
    a, pa: padOf(to), b, pb: padOf(print), src: to.currentSrc || to.src,
    picTo: picTransform(img), parent: d, duration: 640,
    onEnd: () => { close(); print.style.visibility = ''; to.style.opacity = ''; d.inert = false; },
  });
  f.ready.then((flown) => {
    if (!flown) { f.end(); return; }
    print.style.visibility = 'hidden';
    flown.landed.catch(() => {}).then(f.end);
  });
  return true;
}

function showProject(k, { push = false, replace = false, from = null } = {}) {
  if (k < 0 || k >= N) return;
  fillProject(k);
  const url = `#/work/${P[k].id}`;
  if (push && location.hash !== url) { history.pushState({ project: P[k].id }, '', url); pushedRoute = true; }
  else if (replace && location.hash !== url) history.replaceState({ project: P[k].id }, '', url);
  const d = dlg();
  if (!d.open) {
    d.classList.toggle('via-card', !!(from && motion));
    d.showModal();
    root.classList.add('modal-open');
  }
  d.querySelector('.project__scroll').scrollTop = 0;
  $('#pBack').focus({ preventScroll: true });
  if (from && motion) flyCover(from);
}

function hideProject() {
  const d = dlg();
  if (!d.open) return;
  const k = current;
  landing?.();
  const finish = () => {
    d.close();
    d.classList.remove('is-closing', 'is-returning', 'via-card');
    root.classList.remove('modal-open');
    document.title = `${site.name.first} ${site.name.last} — ${site.role.replace(' — ', ', ')}`;
    const link = document.querySelector(`.card__link[data-k="${k}"]`);
    if (link) link.focus({ preventScroll: true });
  };
  if (!motion) finish();
  else if (!flyBack(k, finish)) { d.classList.add('is-closing'); setTimeout(finish, 240); }
}

function closeProject() {
  if (pushedRoute) { pushedRoute = false; history.back(); return; } // hashchange hides it
  history.replaceState(null, '', `${location.pathname}${location.search}#work`);
  hideProject();
}

function route() {
  const m = location.hash.match(/^#\/work\/([\w-]+)/);
  if (m) {
    const k = P.findIndex((p) => p.id === m[1]);
    if (k >= 0) { showProject(k); return; }
  }
  if (dlg().open) { pushedRoute = false; hideProject(); }
}

function wireProject() {
  const d = dlg();
  $('#pBack').addEventListener('click', closeProject);
  $('#pPrev').addEventListener('click', () => showProject((current - 1 + N) % N, { replace: true }));
  $('#pNext').addEventListener('click', () => showProject((current + 1) % N, { replace: true }));
  $('#pNextBig').addEventListener('click', (e) => { e.preventDefault(); showProject((current + 1) % N, { replace: true }); });
  d.addEventListener('cancel', (e) => { e.preventDefault(); closeProject(); });
  d.addEventListener('click', (e) => { if (e.target === d) closeProject(); });
  document.addEventListener('click', (e) => {
    const a = e.target.closest?.('a.card__link, a.feature__link');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    const img = a.closest('.card')?.querySelector('.card__frame img') || a.closest('.feature')?.querySelector('.feature__cover');
    showProject(+a.dataset.k, { push: true, from: img });
  });
  addEventListener('hashchange', route);
}


/* ───────── header: mobile menu, copy email, in-page links that move focus ───────── */
function wireHeader() {
  const bar = $('#bar');
  const menu = $('#menuBtn');
  const nav = $('#nav');
  const setMenu = (open) => {
    menu.setAttribute('aria-expanded', String(open));
    menu.textContent = open ? 'Close' : 'Menu';
    bar.classList.toggle('is-open', open);
  };
  menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && bar.classList.contains('is-open')) { setMenu(false); menu.focus(); } });

  $('#copyBtn').addEventListener('click', async () => {
    const s = $('#copyStatus');
    try {
      await navigator.clipboard.writeText(site.email);
      $('#copyBtn').textContent = 'Copied';
      s.textContent = 'Email address copied to the clipboard.';
    } catch (e) {
      s.textContent = `Could not copy. The address is ${site.email}`;
    }
    setTimeout(() => { $('#copyBtn').textContent = 'Copy email'; s.textContent = ''; }, 2400);
  });

  document.addEventListener('click', (e) => {
    const a = e.target.closest?.('a[href^="#"]:not(.card__link):not(.feature__link)');
    if (!a || a.id === 'pNextBig') return;
    const id = a.getAttribute('href').slice(1);
    if (!id || id.startsWith('/')) return;
    const t = id === 'main' ? $('#main') : document.getElementById(id);
    if (!t) return;
    e.preventDefault();
    t.scrollIntoView({ behavior: motion ? 'smooth' : 'auto', block: 'start' });
    history.replaceState(null, '', `#${id}`);
    const focusEl = id === 'main' || id === 'featured' ? t : t.querySelector('h1, h2') || t;
    if (!focusEl.hasAttribute('tabindex')) focusEl.setAttribute('tabindex', '-1');
    focusEl.focus({ preventScroll: true });
  });
}

function wireReveal() {
  const io = new IntersectionObserver((ents) => ents.forEach((en) => {
    if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
  }), { rootMargin: '0px 0px -6% 0px' });
  $$('.reveal, .rise').forEach((e) => io.observe(e));
  revealCards($$('.card'));
  // ruled lists (stats, timeline, crafts): the rule is drawn, then the words set on it
  arrive($$('.line-in'), { step: 80, cap: 5, threshold: 0.2 });
  // the About portrait is a print like the work cards, and arrives the same way
  arrive($$('.about__photo'), { threshold: 0.18, picture: 'img' });
}

/* Things that arrive together go left to right, top to bottom, `step` ms apart (at most `cap` steps).
   With `picture`, an element waits until its picture can be drawn, so a print never opens on nothing. */
const observers = new Map();
function arrive(els, { step = 90, cap = 3, threshold = 0.2, picture = '' } = {}) {
  if (!motion) { els.forEach((e) => e.classList.add('is-in')); return; }
  const key = `${step}|${cap}|${threshold}|${picture}`;
  let io = observers.get(key);
  if (!io) {
    io = new IntersectionObserver((ents) => {
      const arriving = ents.filter((en) => en.isIntersecting).map((en) => en.target);
      arriving.sort((a, b) => {
        const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
        return (ra.top - rb.top) || (ra.left - rb.left);
      });
      arriving.forEach((el, i) => {
        io.unobserve(el);
        el.style.setProperty('--d', `${Math.min(i, cap) * step}ms`);
        const img = picture ? $(picture, el) : null;
        const ready = !img || img.complete ? Promise.resolve()
          : Promise.race([img.decode().catch(() => {}), new Promise((r) => setTimeout(r, 1200))]);
        ready.then(() => requestAnimationFrame(() => el.classList.add('is-in')));
      });
    }, { threshold, rootMargin: '0px 0px -4% 0px' });
    observers.set(key, io);
  }
  els.forEach((e) => io.observe(e));
}

/* the work grid: each print is laid down, then its picture rises into the window */
function revealCards(cards) {
  arrive(cards, { step: 90, cap: 3, threshold: 0.18, picture: '.card__frame img' });
}

function wireTilt() {
  if (!finePointer) return;
  const grid = $('#grid');
  grid.addEventListener('pointermove', (e) => {
    const c = e.target.closest('.card');
    if (!c || !motion) return;
    const r = c.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    c.style.setProperty('--rx', `${(-y * 5).toFixed(2)}deg`);
    c.style.setProperty('--ry', `${(x * 6).toFixed(2)}deg`);
  });
  grid.addEventListener('pointerout', (e) => {
    const c = e.target.closest('.card');
    if (c && !c.contains(e.relatedTarget)) { c.style.removeProperty('--rx'); c.style.removeProperty('--ry'); }
  });
}

/* ───────── layout: the journey's length, the zoom line ───────── */
let VW = innerWidth, VH = innerHeight;
const J = { lenA: 0, lenB: 0, lenP: 0, start: 0, pinned: true };
let heldOrigin = { x: 0, y: 0, scale: 60 };

function sizeJourney() {
  const short = VH < 560;
  J.pinned = motion && !short;
  root.classList.toggle('journey-static', !J.pinned);
  const k = VW < 760 ? 0.9 : 1;
  J.lenA = VH * 1.1 * k;
  J.lenB = VH * 1.15 * k;
  J.lenP = VH * 1.05 * k;
  const journey = $('#top');
  if (J.pinned) {
    // the flight ends resting on the last project, which the next section then slides over
    journey.style.height = `${Math.round(J.lenA + J.lenB + J.lenP * (F.length - 0.5) + VH)}px`;
    $('#featured').style.top = `${Math.round(J.lenA + J.lenB + J.lenP * 0.5)}px`;
  } else {
    journey.style.height = '';
    $('#featured').style.top = '';
  }
  $('#held').style.height = motion ? `${Math.round(VH * 2.6)}px` : '';
  root.style.setProperty('--vh', `${VH}px`);
  measureHeld();
}

function measureHeld() {
  const wrap = $('#heldText');
  const t = $('.held__target', wrap);
  if (!t) return;
  const saved = wrap.style.transform;
  wrap.style.transform = 'none';
  const wr = wrap.getBoundingClientRect();
  const r = t.getBoundingClientRect();
  const cs = getComputedStyle(t);
  const fs = parseFloat(cs.fontSize) || 100;
  const ink = inkOf(t.textContent, `${cs.fontWeight} 200px ${cs.fontFamily}`);
  // the page draws the letter a little narrower (font-stretch) than a canvas can; map canvas x onto the page
  const k = ink ? clamp((r.width - (parseFloat(cs.letterSpacing) || 0)) / ink.w, 0.7, 1.2) * fs / 200 : 0;
  const inkL = ink ? ink.l * k : r.width * 0.3, inkR = ink ? ink.r * k : r.width * 0.7;
  const cx = r.left - wr.left + (inkL + inkR) / 2;
  // wide enough that the stroke runs past both edges of the screen, wherever the letter sits on it
  const reach = 2 * Math.max(r.left + (inkL + inkR) / 2, VW - r.left - (inkL + inkR) / 2, VH * 0.5);
  heldOrigin = {
    x: cx,
    y: r.top - wr.top + r.height * 0.55,
    scale: reach / Math.max(2, inkR - inkL) * 1.12,
  };
  wrap.style.transformOrigin = `${heldOrigin.x}px ${heldOrigin.y}px`;
  wrap.style.transform = saved;
}

/* where a letter's ink starts and ends, read from pixels: browsers disagree on canvas ink metrics */
function inkOf(text, font) {
  const cv = document.createElement('canvas');
  cv.width = 640; cv.height = 320;
  const c = cv.getContext('2d', { willReadFrequently: true });
  c.font = font;
  c.fillText(text, 200, 240);
  const d = c.getImageData(0, 0, cv.width, cv.height).data;
  let l = cv.width, r = -1;
  for (let y = 0; y < cv.height; y++) {
    for (let x = 0; x < cv.width; x++) {
      if (d[(y * cv.width + x) * 4 + 3] > 127) { if (x < l) l = x; if (x > r) r = x; }
    }
  }
  return r < 0 ? null : { l: l - 200, r: r + 1 - 200, w: c.measureText(text).width };
}

const absTop = (el) => { let y = 0, n = el; while (n) { y += n.offsetTop; n = n.offsetParent; } return y; };
const journeyS = (y) => {
  const rel = y - J.start;
  if (rel < J.lenA) return Math.max(0, rel / J.lenA);
  if (rel < J.lenA + J.lenB) return 1 + (rel - J.lenA) / J.lenB;
  return Math.min(1.5 + F.length, 2 + (rel - J.lenA - J.lenB) / J.lenP);
};
const plateScrollY = (i) => J.start + J.lenA + J.lenB + J.lenP * (i + 0.5);

/* ───────── the loader: covers are printed into a little helix while a drop of ink grows ───────── */
function makeLoader() {
  const el = $('#loader');
  const countEl = $('#loaderCount');
  const statusEl = $('#loaderStatus');
  const t0 = performance.now();
  // a returning visitor (same session) gets a shorter hold
  let seen = false;
  try { seen = sessionStorage.getItem('dj-seen') === '1'; sessionStorage.setItem('dj-seen', '1'); } catch (e) { /* private mode */ }
  let target = 0, shown = 0, stop = false, lastPct = -1;
  const tick = () => {
    shown += (target - shown) * (motion ? 0.12 : 1);
    if (target - shown < 0.004) shown = target;
    el.style.setProperty('--ps', shown.toFixed(3)); // the drop: a transform only, cheap every frame
    const pct = Math.round(shown * 100);
    if (pct !== lastPct) { // the type only changes when the number does
      lastPct = pct;
      countEl.textContent = String(pct).padStart(2, '0');
      el.style.setProperty('--pq', (pct / 100).toFixed(2));
    }
    if (!stop) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  el.addEventListener('animationend', (e) => { if (e.target === el) { stop = true; el.hidden = true; } });
  return {
    progress(v, status) { target = Math.max(target, v); if (status) statusEl.textContent = status; },
    // hold just long enough for the reveal to feel intentional, and let the counter reach 100
    async finish() {
      target = 1;
      statusEl.textContent = 'Ready';
      const rest = (motion ? (seen ? 250 : 900) : 0) - (performance.now() - t0);
      if (rest > 0) await new Promise((r) => setTimeout(r, rest));
      await Promise.race([
        new Promise((r) => { const chk = () => (shown >= 1 ? r() : setTimeout(chk, 40)); chk(); }),
        new Promise((r) => setTimeout(r, motion ? 500 : 0)),
      ]);
      shown = target = 1;
      el.style.setProperty('--ps', '1');
      el.style.setProperty('--pq', '1');
      countEl.textContent = '100';
    },
  };
}

/* ───────── start ───────── */
async function start() {
  applyMotion();
  buildStatic();
  wireHeader();
  wireProject();

  const loader = makeLoader();
  loader.progress(0.04, 'Setting the type');
  try {
    await Promise.race([
      Promise.all(['560', '600', '700', '760', '800'].map((w) => document.fonts.load(`${w} 100px "Mona Sans"`))),
      new Promise((r) => setTimeout(r, 2500)),
    ]);
  } catch (e) { /* fonts are optional */ }

  loader.progress(0.12, 'Loading work');
  let manifest = null;
  try { manifest = (await import('./covers-manifest.js')).default; } catch (e) { /* no saved covers yet */ }
  const coverFor = async (p, variant) => {
    const key = coverKey(p, variant);
    if (manifest && manifest[`${p.id}:${variant}`] === key) {
      const img = await loadImage(`${coverFile(p.id, variant)}?v=${key}`);
      if (img) return { image: img, url: img.src };
    }
    const canvas = await drawCoverVariant(p, variant);
    const url = await new Promise((r) => canvas.toBlob((b) => r(b ? URL.createObjectURL(b) : canvas.toDataURL('image/jpeg', 0.86)), 'image/jpeg', 0.86));
    return { image: canvas, url };
  };
  let done = 0;
  const loaded = await Promise.all(P.map(async (p) => {
    const [spiral, wide] = await Promise.all([coverFor(p, 'spiral'), coverFor(p, 'wide')]);
    done++;
    loader.progress(0.12 + (done / N) * 0.78, `Loading ${pad(done)} / ${pad(N)}`);
    return { spiral, wide };
  }));
  const covers = loaded.map((x) => x.spiral.image);
  const wideCovers = loaded.map((x) => x.wide.image);
  loaded.forEach((x, k) => { coverURLs[k] = x.wide.url; });
  buildFeatures();
  buildWork();
  wireReveal();
  wireTilt();
  sizeJourney();

  loader.progress(0.93, 'Building the stage');
  let scene = null;
  try {
    const { createScene } = await import('./scene.js');
    scene = createScene($('#gl'), { reduced: !motion, mobile: !finePointer });
    scene.setCovers(covers, P.map((p) => p.shape));
    scene.setPortrait(site.about.heroPhoto || site.about.photo.src);
    scene.setFeatured(F.map(({ p, k }) => ({ k, canvas: wideCovers[k], name: p.name })), site.featuredLabel || ['Selected', 'work']);
  } catch (err) {
    console.warn('WebGL unavailable, using the flat layout.', err);
    scene = null;
  }
  if (!scene) {
    root.classList.add('no-gl');
    J.pinned = false;
    root.classList.add('journey-static');
    $('#top').style.height = '';
  }

  await loader.finish();
  root.classList.add('is-ready');
  let introStart = null;
  setTimeout(() => { root.classList.add('is-loaded'); introStart = performance.now(); }, motion ? 650 : 0);
  // once the greeting and headline have landed, drop their animations so the text blends cleanly again
  setTimeout(() => root.classList.add('is-settled'), 3100);
  route();

  if ('serviceWorker' in navigator && !/^(localhost|127\.|\[::1\])/.test(location.hostname)) {
    const register = () => setTimeout(() => navigator.serviceWorker.register('sw.js').catch(() => {}), 1500);
    if (document.readyState === 'complete') register(); else addEventListener('load', register);
  }

  // keyboard: focusing a featured project flies the camera to it
  $('#featureList').addEventListener('focusin', (e) => {
    const a = e.target.closest('.feature__link');
    if (!a || !J.pinned) return;
    const y = plateScrollY(+a.dataset.i) - 0;
    if (Math.abs(scrollY - y) > 4) window.scrollTo({ top: y, behavior: 'auto' });
  });

  const liquid = new Liquid();
  const blockers = 'a, button, dialog, input, .hero__content, .feature__text, .contact__content, .footer, .bar';
  let clock = 0;
  let hover = -1;
  let canPick = false;
  let pickPending = false, pickX = 0, pickY = 0, pickBlocked = false;
  const ptr = { x: 0, y: 0, sx: 0, sy: 0 };
  addEventListener('pointermove', (e) => {
    ptr.x = (e.clientX / VW) * 2 - 1;
    ptr.y = -((e.clientY / VH) * 2 - 1);
    if (e.pointerType === 'mouse') {
      liquid.pointer(e.clientX, e.clientY, clock);
      pickPending = true;
      pickX = e.clientX;
      pickY = e.clientY;
      pickBlocked = !(e.target instanceof Element) || !!e.target.closest(blockers);
    } else if (e.buttons || e.pressure > 0) {
      liquid.pointer(e.clientX, e.clientY, clock);
    }
  }, { passive: true });
  addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') liquid.release(); }, { passive: true });
  addEventListener('scroll', () => liquid.poke(clock), { passive: true });
  addEventListener('click', (e) => {
    if (!scene || !canPick || !(e.target instanceof Element) || e.target.closest(blockers)) return;
    const k = scene.pick(e.clientX, e.clientY);
    if (k >= 0) showProject(k, { push: true });
  });

  // covers, type and the name draw at up to 2.5x; the soft background keeps a lighter ratio
  const dprCap = () => Math.min(devicePixelRatio || 1, 2.5);
  const bgCap = () => Math.min(devicePixelRatio || 1, finePointer ? 1.75 : 1.5);
  let dprFloor = 9; // lowered by the loop if the device struggles
  const sizeScene = (w, h) => { const d = Math.min(dprCap(), dprFloor); scene.resize(w, h, d, Math.min(bgCap(), d)); };
  const nameLines = () => (innerWidth < 700 ? [site.name.first, site.name.last] : [`${site.name.first} ${site.name.last}`]);
  const slots = [$('#heroName'), $('#contactName')];
  const fitName = () => {
    if (!scene) return;
    const hpx = scene.buildName(nameLines(), slots[0].clientWidth);
    slots.forEach((sl) => { sl.style.height = `${Math.round(hpx)}px`; });
    root.style.setProperty('--name-h', `${Math.round(hpx)}px`);
  };
  const sizeAll = () => {
    VW = innerWidth; VH = innerHeight;
    sizeJourney();
    if (scene) { sizeScene(VW, VH); fitName(); }
    liquid.resize();
  };
  sizeAll();
  // a link straight to a section (#contact, #about…) lands right, now that every section has its real height
  const jumpTo = window.__jumpTo && document.getElementById(window.__jumpTo) ? window.__jumpTo : '';
  let moved = false; // once the visitor scrolls, leave them where they are
  ['wheel', 'touchstart', 'keydown'].forEach((t) => addEventListener(t, () => { moved = true; }, { once: true, passive: true }));
  const land = () => {
    if (moved || !jumpTo || location.hash.startsWith('#/')) return;
    document.getElementById(jumpTo).scrollIntoView({ behavior: 'instant', block: 'start' });
  };
  land();
  if (jumpTo) history.replaceState(null, '', `${location.pathname}${location.search}#${jumpTo}`);
  let rt;
  addEventListener('resize', () => {
    clearTimeout(rt);
    rt = setTimeout(() => {
      if (innerWidth !== VW || Math.abs(innerHeight - VH) > 140) sizeAll();
      else if (scene && innerHeight !== scene.layout.h) { sizeScene(innerWidth, innerHeight); liquid.resize(); }
    }, 120);
  });
  // sections settle their height once the fonts are in; land a section link again after that
  document.fonts?.ready.then(() => { fitName(); measureHeld(); land(); });
  addEventListener('load', () => setTimeout(land, 60), { once: true });

  /* ───── the loop ─────
     Each frame reads every rect first, then writes, and only writes what changed,
     so the browser never has to lay the page out twice in one frame. When nothing is
     moving the canvas is left alone, and if a device can't keep up the canvas quietly
     drops to a lower resolution instead of stuttering. */
  const journey = $('#top');
  const pin = $('.journey__pin');
  const glCanvas = $('#gl');
  const contact = $('#contact');
  const held = $('#held');
  const heldText = $('#heldText');
  const heldInk = $('#heldInk');
  const bar = $('#bar');
  const navLinks = $$('#nav a');
  const sections = $$('main > section');
  const heroContent = $('#heroContent');
  const heroParts = [...heroContent.children];
  const cue = $('#scrollCue');
  const features = $$('.feature').map((f) => ({ el: f, parts: [...f.querySelectorAll('.feature__text, .feature__actions')] }));
  const ticks = $$('.rail__tick');
  const rail = $('#featureRail');
  const heroStage = $('#heroStage'), contactStage = $('#contactStage');
  const heroSlot = $('#heroName'), contactSlot = $('#contactName');
  const wave = $('.wave'), floorTrack = $('#floorTrack'), craft = $('#craft');
  const liveCovers = new Set();
  const coverIO = new IntersectionObserver((ents) => ents.forEach((en) => {
    if (en.isIntersecting) liveCovers.add(en.target); else liveCovers.delete(en.target);
  }));
  $$('.card__frame img').forEach((i) => coverIO.observe(i));

  // widths that only change on resize
  let barH = bar.offsetHeight, waveHalf = wave ? wave.clientWidth / 2 : 1, floorHalf = floorTrack ? floorTrack.scrollWidth / 2 : 1;
  addEventListener('resize', () => setTimeout(() => {
    barH = bar.offsetHeight;
    waveHalf = wave ? wave.clientWidth / 2 : 1;
    floorHalf = floorTrack ? floorTrack.scrollWidth / 2 : 1;
  }, 200));

  // write a style or attribute only when its value changes
  const memo = new WeakMap();
  const put = (el, prop, val) => {
    let m = memo.get(el);
    if (!m) memo.set(el, (m = {}));
    if (m[prop] === val) return;
    m[prop] = val;
    if (prop[0] === '-') el.style.setProperty(prop, val);
    else el.style[prop] = val;
  };
  const putAttr = (el, name, val) => { if (el.getAttribute(name) !== val) el.setAttribute(name, val); };

  const st = {
    time: 0, p: 0, spiralX: 0, spiralY: 0, radius: 1, spin: 0, spiralOn: true, shadowAlpha: 1,
    nameAlpha: 1, nameDrop: 0, negative: false, craftOn: false, craftQ: 0, hover: -1,
    inkA: { top: 0, bottom: 0, amp: 0, on: false }, inkB: { top: 0, amp: 0, on: false },
    liquid, liquidAlpha: 1,
  };
  const t0 = performance.now();
  let last = t0;
  let sm = scrollY;
  let lean = 0;
  let lastActive = '';
  let activeF = -2;
  let lastInput = 0;
  let forceFrames = 4;
  let lastRendered = -1;
  const intervals = [];
  let dpr = scene ? Math.min(dprCap(), dprFloor) : 1;
  addEventListener('scroll', () => { lastInput = clock; }, { passive: true });
  addEventListener('pointermove', () => { lastInput = clock; }, { passive: true });
  addEventListener('resize', () => { forceFrames = 6; });
  reduceQuery.addEventListener?.('change', () => { forceFrames = 6; });

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    clock = (now - t0) / 1000;
    const y = scrollY;

    /* ── read ── */
    const probe = barH / 2;
    const mid = VH * 0.38;
    let theme = 'light', active = '';
    const rects = {};
    for (const sec of sections) {
      const r = sec.getBoundingClientRect();
      rects[sec.id] = r;
      if (r.top <= probe && r.bottom > probe) theme = sec.dataset.theme || 'light';
      if (r.top <= mid && r.bottom > mid) active = sec.id;
    }
    const hr = rects.held, crr = rects.craft, jr = rects.top, cr = rects.contact;
    const coverRects = [];
    if (motion) for (const img of liveCovers) coverRects.push([img, img.parentElement.getBoundingClientRect()]);
    const journeyOn = jr.bottom > 0;
    const contactOn = cr.top < VH;
    const inContact = contactOn && !journeyOn;
    const drawing = !!scene && (journeyOn || contactOn) && !dlg().open;
    const pinTop = drawing && !inContact ? pin.getBoundingClientRect().top : 0;
    const stage = drawing ? (inContact ? contactStage : heroStage).getBoundingClientRect() : null;
    const slot = drawing ? (inContact ? contactSlot : heroSlot).getBoundingClientRect() : null;

    /* ── compute ── */
    const prevSm = sm;
    sm += (y - sm) * (motion ? 1 - Math.exp(-dt * 8) : 1);
    if (Math.abs(y - sm) < 0.05) sm = y;
    const vel = (sm - prevSm) / Math.max(dt, 1e-3);
    lean += ((motion ? clamp(vel * 0.0002, -0.28, 0.28) : 0) - lean) * (1 - Math.exp(-dt * 6));
    if (Math.abs(lean) < 1e-4) lean = 0;
    ptr.sx += (ptr.x - ptr.sx) * (1 - Math.exp(-dt * 3));
    ptr.sy += (ptr.y - ptr.sy) * (1 - Math.exp(-dt * 3));
    const s = J.pinned ? journeyS(sm) : 0;
    if (active === 'top' && s >= 1.6) active = 'featured';

    /* ── write: header ── */
    putAttr(bar, 'data-theme', theme);
    bar.classList.toggle('is-scrolled', y > 8);
    if (active !== lastActive) {
      lastActive = active;
      navLinks.forEach((a) => {
        const id = a.getAttribute('href').slice(1);
        if (id === active || (id === 'featured' && active === 'work')) a.setAttribute('aria-current', 'location');
        else a.removeAttribute('aria-current');
      });
    }

    /* ── write: the zoom line dives into one letter and comes out in the dark ── */
    if (hr.bottom > 0 && hr.top < VH) {
      const hp = motion ? clamp(-hr.top / Math.max(1, hr.height - VH)) : 0;
      // the words rise while the section slides in, so it is never an empty screen
      put(heldText, '--rise', motion ? (1 - smooth(VH * 0.12, VH * 0.85, hr.top)).toFixed(3) : '1');
      if (motion) {
        const z = smooth(0.1, 0.92, hp);
        const sc = Math.exp(Math.pow(z, 2.1) * Math.log(heldOrigin.scale));
        put(heldText, 'transform', sc > 1.0005 ? `scale(${sc.toFixed(4)})` : 'none');
        // the last of the paper goes dark with the stroke, so the screen always ends fully black
        put(heldInk, 'opacity', smooth(0.9, 1, z).toFixed(3));
        putAttr(held, 'data-theme', z > 0.85 ? 'dark' : 'light');
      }
    }

    /* ── write: craft wave and floor follow the scroll ── */
    if (motion && crr.bottom > 0 && crr.top < VH) {
      const off = -crr.top;
      if (wave) put(wave, 'transform', `translate3d(${(-((off * 0.15) % waveHalf)).toFixed(1)}px,0,0)`);
      if (floorTrack) put(floorTrack, 'transform', `translate3d(${(-((off * 0.35 + 4000) % floorHalf)).toFixed(1)}px,0,0)`);
    }

    /* ── write: work covers drift inside their prints ── */
    for (const [img, r] of coverRects) put(img, '--py', `${(((r.top + r.height / 2) - VH / 2) / VH * -18).toFixed(1)}px`);

    /* ── write: the hero fades in blocks, captions arrive with their prints ── */
    if (J.pinned && journeyOn) {
      heroParts.forEach((el, i) => {
        const a = 1 - smooth(0.03 + i * 0.025, 0.36 + i * 0.025, s);
        put(el, 'opacity', a.toFixed(3));
        put(el, 'transform', a > 0.999 ? '' : `translate3d(0, ${(-(1 - a) * (50 + i * 14)).toFixed(1)}px, 0)`);
      });
      put(heroContent, 'visibility', s > 0.6 ? 'hidden' : '');
      put(cue, 'opacity', (1 - smooth(0.02, 0.2, s)).toFixed(3));
      put(rail, 'opacity', smooth(1.7, 2.1, s).toFixed(3));
    }

    canPick = drawing && ((journeyOn && jr.bottom > VH * 0.5) || cr.top < VH * 0.35);
    // contact sits above the page, so its full-screen canvas must not linger once contact is out of view
    const glWasHidden = glCanvas.style.visibility === 'hidden';
    put(glCanvas, 'visibility', !drawing && !contactOn && glCanvas.parentNode === contact ? 'hidden' : '');
    if (glWasHidden && drawing) forceFrames = Math.max(forceFrames, 3);
    if (!drawing) { lastRendered = -1; return; }

    // the canvas lives in whichever section shows it (so text there can blend with it),
    // and travels with the pinned stage as it scrolls away
    const home = inContact ? contact : pin;
    if (glCanvas.parentNode !== home) { home.prepend(glCanvas); forceFrames = 3; }
    put(glCanvas, 'transform', pinTop < -0.5 ? `translate3d(0, ${pinTop.toFixed(1)}px, 0)` : '');
    // contact's scene fades up out of the black the zoom line ends on, as the section rises
    put(glCanvas, 'opacity', inContact && motion ? smooth(VH, VH * 0.4, cr.top).toFixed(3) : '');

    // hovering a card in the spiral (checked once per frame, not per mouse event)
    if (pickPending) {
      pickPending = false;
      const k = canPick && !pickBlocked ? scene.pick(pickX, pickY) : -1;
      if (k !== hover) { hover = k; root.classList.toggle('over-card', hover >= 0); }
    }

    // skip drawing when nothing on the canvas can have changed
    const intro = introStart == null ? 0 : motion ? easeOut((now - introStart) / 2400) : 1;
    const settling = introStart == null || now - introStart < 4200;
    const busy = Math.abs(y - sm) > 0.05 || lean !== 0 || clock - lastInput < 7.5 || settling
      || Math.abs(ptr.x - ptr.sx) > 0.001 || Math.abs(ptr.y - ptr.sy) > 0.001;
    if (!busy && forceFrames <= 0) { lastRendered = -1; return; }
    if (forceFrames > 0) forceFrames--;

    // the spiral sits in its stage, never across the text
    const L = scene.layout;
    const wpp = L.worldPerPx;
    const half1 = (L.R + L.wide[0] / 2) / wpp;
    const room = stage.width + Math.max(0, L.w - stage.right) * 0.9;
    const S = clamp(room / (2 * half1), 0.6, 1.15);
    const cxPx = stage.width >= 2 * half1 * S ? stage.left + stage.width / 2 : stage.left + half1 * S;
    const sy = stage.top - pinTop; // the stage as it sits in the pinned frame
    st.scale = S;
    st.spiralX = (cxPx - L.w / 2) * wpp;
    st.spiralY = (L.h / 2 - (sy + stage.height / 2)) * wpp;
    st.nameRect = { x: slot.left, y: slot.top - pinTop, w: slot.width, h: slot.height };
    st.lean = lean;
    // stacked layouts: cards appear below the text, never behind it
    st.clipTop = L.w <= 1000 && (inContact || s < 0.25) ? sy - 24 : -1e5;
    // touch screens have no cursor: the drop rests in the 3D stage, away from the text
    if (!finePointer) {
      liquid.home.x = stage.left + stage.width / 2;
      liquid.home.y = clamp(stage.top + stage.height * 0.5, L.h * 0.25, L.h * 0.9);
    }

    if (inContact) {
      const prog = clamp((VH - cr.top) / Math.max(1, cr.height));
      st.negative = true;
      st.p = motion ? prog * 2.4 : 0.4;
      st.shadowAlpha = 0;
      st.radius = 1;
      st.nameReveal = motion ? easeOut((VH - slot.top) / (slot.height * 1.6)) : 1;
    } else {
      st.negative = false;
      const open = easeIO(clamp(s - 1));
      st.p = motion ? -0.45 + s * 1.6 + (J.pinned ? 0 : sm / VH) : 0;
      st.shadowAlpha = 1 - open;
      st.radius = 1 + open * 2.4;
      st.nameReveal = motion ? easeOut(((now - (introStart ?? now)) / 1000 - 0.25) / 1.4) : 1;
    }
    // on touch screens there is no cursor to follow: the drop steps aside while the prints fly past
    st.liquidAlpha = finePointer ? 1 : (inContact ? 1 : 1 - smooth(0.9, 1.5, s)) * (1 - smooth(L.h * 0.55, L.h * 0.95, stage.top));
    if (motion) {
      st.p -= (1 - intro) * 5.5;
      st.radius *= 0.35 + 0.65 * intro;
      st.spin = (1 - intro) * -1.2;
    } else {
      st.spin = 0;
    }
    st.hover = hover;
    st.time = clock;
    liquid.update(dt, clock, !motion);
    scene.update(st);
    const plate = scene.updateJourney({
      on: !inContact && J.pinned, s, motion, px: ptr.sx, py: ptr.sy, hover,
      center: { x: st.spiralX, y: st.spiralY, S },
    });

    /* captions follow the active print */
    const ai = J.pinned && !inContact ? plate.index : -1;
    features.forEach((f, i) => {
      const u = i === ai ? plate.u : i < ai ? 1 : 0;
      const a = i === ai ? smooth(0.08, 0.3, u) * (1 - smooth(0.74, 0.94, u)) : 0;
      const op = J.pinned ? a.toFixed(3) : '';
      const tf = J.pinned ? `translate3d(0, ${((0.5 - u) * 70).toFixed(1)}px, 0)` : '';
      for (const part of f.parts) { put(part, 'opacity', op); put(part, 'transform', tf); }
      f.el.classList.toggle('is-active', a > 0.5);
    });
    if (ai !== activeF) {
      activeF = ai;
      ticks.forEach((t, i) => t.classList.toggle('is-on', i === ai));
    }
    scene.render();

    // if this device can't hold ~45 fps while drawing, step the resolution down (never up)
    if (lastRendered >= 0) {
      intervals.push(now - lastRendered);
      if (intervals.length >= 90) {
        const med = intervals.sort((a, b) => a - b)[45];
        intervals.length = 0;
        if (med > 22 && dpr > 1) {
          dpr = Math.max(1, dpr - 0.25);
          dprFloor = dpr;
          scene.setPixelRatio(dpr, Math.min(bgCap(), dpr));
        }
      }
    }
    lastRendered = now;
  }
  requestAnimationFrame(frame);

  // sharper prints for the featured plates and their grid cards, fetched once the page is open
  const sharpen = () => F.forEach(async ({ p, k }) => {
    const key = coverKey(p, 'hd');
    if (!manifest || manifest[`${p.id}:hd`] !== key) return;
    const img = await loadImage(`${coverFile(p.id, 'hd')}?v=${key}`);
    if (!img) return;
    try { await img.decode(); } catch (e) { return; }
    scene?.upgradePlate(k, img);
    const old = coverURLs[k];
    coverURLs[k] = img.src;
    $$('.card__frame img, .feature__cover').forEach((im) => { if (im.src === old) im.src = img.src; });
    forceFrames = 2;
  });
  (window.requestIdleCallback || ((f) => setTimeout(f, 1500)))(sharpen, { timeout: 5000 });
}

start();
