import { site } from './content.js';
import { composeCover, shotSrc } from './covers.js';
import { Liquid } from './liquid.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const pad = (n) => String(n).padStart(2, '0');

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
  $('#stats').append(...a.stats.map((s) => h('li', { class: 'reveal' }, h('strong', {}, s.value), h('span', {}, s.label))));
  $('#timeline').append(...a.experience.map((x) => h('li', { class: 'tl reveal' },
    h('p', { class: 'tl__when' }, x.when),
    h('div', { class: 'tl__body' },
      h('h3', { class: 'tl__what' }, x.what),
      h('p', { class: 'tl__where' }, x.where),
      x.points && x.points.length ? h('ul', { class: 'tl__points' }, x.points.map((t) => h('li', {}, t))) : null))));

  $('#crafts').append(...site.crafts.map((c, i) => h('li', { class: 'craft__item reveal' },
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
    if (!b) return;
    $$('button', filters).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    const g = b.dataset.group;
    let shown = 0;
    $$('.card').forEach((c) => {
      const on = g === 'All' || c.dataset.group === g;
      c.hidden = !on;
      if (on) shown++;
    });
    $('#filterStatus').textContent = `Showing ${shown} project${shown === 1 ? '' : 's'}${g === 'All' ? '' : ` from ${g}`}.`;
  });

  const grid = $('#grid');
  P.forEach((p, k) => {
    grid.append(h('li', { class: `card reveal${k === 0 ? ' card--feature' : ''}`, 'data-group': p.group || '' },
      h('div', { class: 'card__media' }, h('span', { class: 'card__frame' }, h('img', { src: coverURLs[k], alt: '', width: 1024, height: 768, decoding: 'async' }))),
      h('div', { class: 'card__body' },
        h('p', { class: 'card__meta' }, `${p.type} · ${p.year}`),
        h('h3', { class: 'card__title' }, h('a', { class: 'card__link', href: `#/work/${p.id}`, 'data-k': k }, p.name)),
        h('p', { class: 'card__summary' }, p.summary),
        h('ul', { class: 'card__tags', 'aria-label': 'Stack' }, (p.stack || []).slice(0, 4).map((t) => h('li', {}, t))),
        h('span', { class: 'card__cta', 'aria-hidden': 'true' }, 'Read case study →'))));
  });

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
  const shots = p.shots || [];
  $('#pGallery').replaceChildren(...shots.map((s, i) => h('figure', { class: `shot ${/^(org|wulflex|scribe)/.test(s) ? 'shot--panel' : /^xmas-home/.test(s) ? 'shot--wide' : ''}` },
    h('img', { src: shotSrc(s), alt: `${p.name}, screen ${i + 1} of ${shots.length}`, loading: 'lazy', decoding: 'async' }))));
  $('#pGalleryWrap').hidden = !shots.length;
  const nk = (k + 1) % N;
  $('#pNextName').textContent = P[nk].name;
  $('#pNextBig').href = `#/work/${P[nk].id}`;
  document.title = `${p.name} — Dennis Johnson`;
}

// the cover flies from its card into the case study
function flyCover(fromImg) {
  const d = dlg();
  const to = $('#pCover');
  const a = fromImg.getBoundingClientRect();
  const b = to.getBoundingClientRect();
  if (!a.width || !b.width) return;
  const ghost = fromImg.cloneNode();
  ghost.className = 'fly';
  Object.assign(ghost.style, { left: `${b.left}px`, top: `${b.top}px`, width: `${b.width}px`, height: `${b.height}px` });
  d.append(ghost);
  to.style.opacity = '0';
  d.classList.add('is-flying');
  const sx = a.width / b.width, sy = a.height / b.height;
  ghost.animate([
    { transform: `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${sx}, ${sy})` },
    { transform: 'none' },
  ], { duration: 720, easing: 'cubic-bezier(0.2, 0.75, 0.1, 1)' }).finished.finally(() => {
    to.style.opacity = '';
    ghost.parentNode && ghost.parentNode.removeChild(ghost);
    d.classList.remove('is-flying');
  });
}

function showProject(k, { push = false, replace = false, from = null } = {}) {
  if (k < 0 || k >= N) return;
  fillProject(k);
  const url = `#/work/${P[k].id}`;
  if (push && location.hash !== url) { history.pushState({ project: P[k].id }, '', url); pushedRoute = true; }
  else if (replace && location.hash !== url) history.replaceState({ project: P[k].id }, '', url);
  const d = dlg();
  if (!d.open) {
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
  const finish = () => {
    d.classList.remove('is-closing');
    d.close();
    root.classList.remove('modal-open');
    document.title = `${site.name.first} ${site.name.last} — ${site.role.replace(' — ', ', ')}`;
    const link = document.querySelector(`.card__link[data-k="${k}"]`);
    if (link) link.focus({ preventScroll: true });
  };
  if (!motion) finish();
  else { d.classList.add('is-closing'); setTimeout(finish, 240); }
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
    const a = e.target.closest('a.card__link, a.feature__link');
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
    const a = e.target.closest('a[href^="#"]:not(.card__link):not(.feature__link)');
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
  const c = document.createElement('canvas').getContext('2d');
  c.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  const m = c.measureText(t.textContent);
  const inkL = -m.actualBoundingBoxLeft, inkR = m.actualBoundingBoxRight;
  heldOrigin = {
    x: r.left - wr.left + (inkL + inkR) / 2,
    y: r.top - wr.top + r.height * 0.55,
    scale: Math.max(VW, VH) / Math.max(2, inkR - inkL) * 1.3,
  };
  wrap.style.transformOrigin = `${heldOrigin.x}px ${heldOrigin.y}px`;
  wrap.style.transform = saved;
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
  const deck = $('#loaderDeck');
  const countEl = $('#loaderCount');
  const statusEl = $('#loaderStatus');
  const t0 = performance.now();
  let target = 0, shown = 0, stop = false;
  const tick = (now) => {
    shown += (target - shown) * (motion ? 0.09 : 1);
    if (target - shown < 0.004) shown = target;
    el.style.setProperty('--p', shown.toFixed(4));
    el.style.setProperty('--spin', `${(shown * 200 + (motion ? (now - t0) * 0.03 : 0)).toFixed(2)}deg`);
    countEl.textContent = String(Math.round(shown * 100)).padStart(2, '0');
    if (!stop) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  el.addEventListener('animationend', (e) => { if (e.target === el) { stop = true; el.hidden = true; } });
  return {
    progress(v, status) { target = Math.max(target, v); if (status) statusEl.textContent = status; },
    print(canvas, i, n) {
      const card = h('div', { class: 'loader__card', style: `--i:${i};--n:${n}` });
      card.append(canvas);
      deck.append(card);
    },
    // hold long enough for the prints to land, and let the counter reach 100
    async finish() {
      target = 1;
      statusEl.textContent = 'Ready';
      const rest = (motion ? 1500 : 0) - (performance.now() - t0);
      if (rest > 0) await new Promise((r) => setTimeout(r, rest));
      // give the counter a moment to roll up, but never wait on animation frames (paused in background tabs)
      await Promise.race([
        new Promise((r) => { const chk = () => (shown >= 1 ? r() : setTimeout(chk, 40)); chk(); }),
        new Promise((r) => setTimeout(r, motion ? 900 : 0)),
      ]);
      shown = target = 1;
      el.style.setProperty('--p', '1');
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

  loader.progress(0.1);
  const small = Math.min(innerWidth, innerHeight) < 700;
  const covers = [];
  const wideCovers = [];
  for (let k = 0; k < N; k++) {
    covers.push(await composeCover(P[k], small ? 0.62 : 1));
    wideCovers.push(await composeCover({ ...P[k], shape: 'wide' }, small ? 0.62 : 1, { withLabel: false }));
    loader.print(covers[k], k, N);
    loader.progress(0.1 + ((k + 1) / N) * 0.8, `Printing ${pad(k + 1)} / ${pad(N)} · ${P[k].name}`);
  }
  wideCovers.forEach((c, k) => { coverURLs[k] = c.toDataURL('image/jpeg', 0.86); });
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
    scene.setPortrait(site.about.photo.src);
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
  const ptr = { x: 0, y: 0, sx: 0, sy: 0 };
  addEventListener('pointermove', (e) => {
    ptr.x = (e.clientX / VW) * 2 - 1;
    ptr.y = -((e.clientY / VH) * 2 - 1);
    if (e.pointerType === 'mouse') {
      liquid.pointer(e.clientX, e.clientY, clock);
      hover = scene && canPick && !e.target.closest(blockers) ? scene.pick(e.clientX, e.clientY) : -1;
      root.classList.toggle('over-card', hover >= 0);
    } else if (e.buttons || e.pressure > 0) {
      liquid.pointer(e.clientX, e.clientY, clock);
    }
  }, { passive: true });
  addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') liquid.release(); }, { passive: true });
  addEventListener('scroll', () => liquid.poke(clock), { passive: true });
  addEventListener('click', (e) => {
    if (!scene || !canPick || e.target.closest(blockers)) return;
    const k = scene.pick(e.clientX, e.clientY);
    if (k >= 0) showProject(k, { push: true });
  });

  const dprCap = () => Math.min(devicePixelRatio || 1, finePointer ? 1.75 : 1.5);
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
    if (scene) { scene.resize(VW, VH, dprCap()); fitName(); }
    liquid.resize();
  };
  sizeAll();
  // a link straight to a section (#contact, #about…) lands right, now that every section has its real height
  const jumpTo = location.hash.slice(1);
  if (jumpTo && !jumpTo.startsWith('/') && document.getElementById(jumpTo)) {
    document.getElementById(jumpTo).scrollIntoView({ behavior: 'instant', block: 'start' });
  }
  let rt;
  addEventListener('resize', () => {
    clearTimeout(rt);
    rt = setTimeout(() => { if (innerWidth !== VW || Math.abs(innerHeight - VH) > 140) sizeAll(); }, 150);
  });
  document.fonts?.ready.then(() => { fitName(); measureHeld(); });

  /* ───── the loop ───── */
  const journey = $('#top');
  const pin = $('.journey__pin');
  const glCanvas = $('#gl');
  const contact = $('#contact');
  const held = $('#held');
  const heldText = $('#heldText');
  const bar = $('#bar');
  const navLinks = $$('#nav a');
  const sections = $$('main > section');
  const heroContent = $('#heroContent');
  const heroParts = [...heroContent.children];
  const cue = $('#scrollCue');
  const features = $$('.feature');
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

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    clock = (now - t0) / 1000;
    J.start = absTop(journey);

    const prevSm = sm;
    sm += (scrollY - sm) * (motion ? 1 - Math.exp(-dt * 8) : 1);
    const vel = (sm - prevSm) / Math.max(dt, 1e-3);
    lean += ((motion ? clamp(vel * 0.0002, -0.28, 0.28) : 0) - lean) * (1 - Math.exp(-dt * 6));
    ptr.sx += (ptr.x - ptr.sx) * (1 - Math.exp(-dt * 3));
    ptr.sy += (ptr.y - ptr.sy) * (1 - Math.exp(-dt * 3));

    /* header: theme under it, active link */
    const probe = bar.offsetHeight / 2;
    const mid = VH * 0.38;
    let theme = 'light', active = '';
    for (const s of sections) {
      const r = s.getBoundingClientRect();
      if (r.top <= probe && r.bottom > probe) theme = s.dataset.theme || 'light';
      if (r.top <= mid && r.bottom > mid) active = s.id;
    }
    const s = J.pinned ? journeyS(sm) : 0;
    if (active === 'top' && s >= 1.6) active = 'featured';
    bar.dataset.theme = theme;
    bar.classList.toggle('is-scrolled', scrollY > 8);
    if (active !== lastActive) {
      lastActive = active;
      navLinks.forEach((a) => {
        const id = a.getAttribute('href').slice(1);
        if (id === active || (id === 'featured' && active === 'work')) a.setAttribute('aria-current', 'location');
        else a.removeAttribute('aria-current');
      });
    }

    /* the zoom line: the page dives into one letter and comes out in the dark */
    const hr = held.getBoundingClientRect();
    if (hr.bottom > 0 && hr.top < VH) {
      const hp = motion ? clamp(-hr.top / Math.max(1, hr.height - VH)) : 0;
      const rise = smooth(0, 0.16, hp);
      heldText.style.setProperty('--rise', rise.toFixed(3));
      if (motion) {
        const z = smooth(0.22, 0.94, hp);
        const sc = Math.exp(Math.pow(z, 2.1) * Math.log(heldOrigin.scale));
        heldText.style.transform = sc > 1.0005 ? `scale(${sc.toFixed(4)})` : 'none';
        held.dataset.theme = z > 0.85 ? 'dark' : 'light';
      }
    }

    /* craft: wave and floor follow the scroll instead of running on their own */
    const crr = craft.getBoundingClientRect();
    if (crr.bottom > 0 && crr.top < VH && motion) {
      const off = -crr.top;
      if (wave) wave.style.transform = `translate3d(${(-(off * 0.15) % (wave.clientWidth / 2)).toFixed(1)}px,0,0)`;
      if (floorTrack) floorTrack.style.transform = `translate3d(${(-((off * 0.35 + 4000) % (floorTrack.scrollWidth / 2))).toFixed(1)}px,0,0)`;
    }

    /* work covers drift inside their prints */
    if (motion) {
      for (const img of liveCovers) {
        const r = img.parentElement.getBoundingClientRect();
        img.style.setProperty('--py', `${(((r.top + r.height / 2) - VH / 2) / VH * -18).toFixed(1)}px`);
      }
    }

    /* journey DOM: hero fades, captions arrive with their prints */
    const jr = journey.getBoundingClientRect();
    const journeyOn = jr.bottom > 0;
    let plate = { index: -1, u: 0 };
    if (J.pinned && journeyOn) {
      // each block fades on its own, so the blended text inside stays readable
      heroParts.forEach((el, i) => {
        const a = 1 - smooth(0.03 + i * 0.025, 0.36 + i * 0.025, s);
        el.style.opacity = a.toFixed(3);
        el.style.transform = a > 0.999 ? '' : `translate3d(0, ${(-(1 - a) * (50 + i * 14)).toFixed(1)}px, 0)`;
      });
      heroContent.style.visibility = s > 0.6 ? 'hidden' : '';
      cue.style.opacity = (1 - smooth(0.02, 0.2, s)).toFixed(3);
      rail.style.opacity = smooth(1.7, 2.1, s).toFixed(3);
    }

    const cr = contact.getBoundingClientRect();
    const contactOn = cr.top < VH;
    canPick = !dlg().open && ((journeyOn && jr.bottom > VH * 0.5) || cr.top < VH * 0.35);
    if (!scene || (!journeyOn && !contactOn) || dlg().open) return;

    const intro = introStart == null ? 0 : motion ? easeOut((now - introStart) / 2400) : 1;
    const inContact = contactOn && !journeyOn;
    // the canvas lives inside whichever section shows it, so text there can blend with it
    const home = inContact ? contact : pin;
    if (glCanvas.parentNode !== home) home.prepend(glCanvas);

    // the spiral sits in its stage, never across the text
    const L = scene.layout;
    const stage = (inContact ? contactStage : heroStage).getBoundingClientRect();
    const slot = (inContact ? contactSlot : heroSlot).getBoundingClientRect();
    const wpp = L.worldPerPx;
    const half1 = (L.R + L.wide[0] / 2) / wpp;
    const room = stage.width + Math.max(0, VW - stage.right) * 0.9;
    const S = clamp(room / (2 * half1), 0.6, 1.15);
    const cxPx = stage.width >= 2 * half1 * S ? stage.left + stage.width / 2 : stage.left + half1 * S;
    st.scale = S;
    st.spiralX = (cxPx - VW / 2) * wpp;
    st.spiralY = (VH / 2 - (stage.top + stage.height / 2)) * wpp;
    st.nameRect = { x: slot.left, y: slot.top, w: slot.width, h: slot.height };
    st.lean = lean;
    st.clipTop = VW <= 1000 && s < 0.25 ? stage.top - 24 : -1e5;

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
    plate = scene.updateJourney({
      on: !inContact && J.pinned, s, motion, px: ptr.sx, py: ptr.sy, hover,
      center: { x: st.spiralX, y: st.spiralY, S },
    });

    /* captions follow the active print */
    const ai = J.pinned && !inContact ? plate.index : -1;
    features.forEach((f, i) => {
      const u = i === ai ? plate.u : i < ai ? 1 : 0;
      const a = i === ai ? smooth(0.08, 0.3, u) * (1 - smooth(0.74, 0.94, u)) : 0;
      const ty = ((0.5 - u) * 70).toFixed(1);
      for (const part of f._parts || (f._parts = [...f.querySelectorAll('.feature__text, .feature__actions')])) {
        part.style.opacity = J.pinned ? a.toFixed(3) : '';
        part.style.transform = J.pinned ? `translate3d(0, ${ty}px, 0)` : '';
      }
      f.classList.toggle('is-active', a > 0.5);
    });
    if (ai !== activeF) {
      activeF = ai;
      ticks.forEach((t, i) => t.classList.toggle('is-on', i === ai));
    }
    scene.render();
  }
  requestAnimationFrame(frame);
}

start();
