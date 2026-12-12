import { site } from './content.js';
import { composeCover, shotSrc } from './covers.js';
import { Liquid } from './liquid.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const pad = (n) => String(n).padStart(2, '0');

const root = document.documentElement;
const P = site.projects;
const N = P.length;
const finePointer = matchMedia('(pointer: fine)').matches;
const prefersReduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ───────── motion preference: system setting, overridable in the header ───────── */
let motion = (() => {
  try { const v = localStorage.getItem('motion'); if (v) return v === 'on'; } catch (e) { /* private mode */ }
  return !prefersReduced;
})();
function applyMotion() {
  root.classList.toggle('motion-off', !motion);
  const b = $('#motionBtn');
  b.setAttribute('aria-pressed', String(motion));
  $('#motionState').textContent = motion ? 'on' : 'off';
  b.title = motion ? 'Turn animations off' : 'Turn animations on';
}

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
  $('#heroEyebrow').textContent = `${fullName} · ${site.role}`;
  $('#heroTitle').append(h('span', { class: 'sr-only' }, `${fullName}, ${site.role.replace(' — ', ', ')}. `), site.headline);
  $('#heroLead').textContent = site.lead;
  $('#heroFacts').append(...site.facts.map((f) => h('div', {}, h('dt', {}, f.value), h('dd', {}, f.label))));

  // experience
  const a = site.about;
  $('#stats').append(...a.stats.map((s) => h('li', { class: 'reveal' }, h('strong', {}, s.value), h('span', {}, s.label))));
  $('#timeline').append(...a.experience.map((x) => h('li', { class: 'tl reveal' },
    h('p', { class: 'tl__when' }, x.when),
    h('div', { class: 'tl__body' },
      h('h3', { class: 'tl__what' }, x.what),
      h('p', { class: 'tl__where' }, x.where),
      x.points && x.points.length ? h('ul', { class: 'tl__points' }, x.points.map((t) => h('li', {}, t))) : null))));

  // craft
  $('#crafts').append(...site.crafts.map((c, i) => h('li', { class: 'craft__item reveal' },
    h('span', { class: 'craft__num', 'aria-hidden': 'true' }, pad(i + 1)),
    h('h3', { class: 'craft__name' }, c.name),
    h('p', { class: 'craft__line' }, c.line))));
  $('#tools').append(...a.toolbox.flatMap((t) => [h('dt', {}, t.group), h('dd', {}, t.items)]));

  // about
  $('#aboutTitle').textContent = site.held;
  const img = $('#aboutImg');
  img.src = a.photo.src;
  img.alt = a.photo.alt;
  $('#aboutCaption').append(h('strong', {}, a.award.title), ' ', a.award.detail);
  $('#aboutText').append(h('p', { class: 'about__lead reveal' }, a.lead), ...a.paragraphs.map((t) => h('p', { class: 'reveal' }, t)));

  // contact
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

  // a slow row of covers over a mirror floor, in the craft room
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
    const a = e.target.closest('a.card__link');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    const img = a.closest('.card')?.querySelector('.card__frame img');
    showProject(+a.dataset.k, { push: true, from: img });
  });
  addEventListener('hashchange', route);
}

/* ───────── header: active section, theme, mobile menu, motion switch ───────── */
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

  $('#motionBtn').addEventListener('click', () => {
    motion = !motion;
    try { localStorage.setItem('motion', motion ? 'on' : 'off'); } catch (e) { /* ignore */ }
    applyMotion();
  });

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

  // in-page links: scroll, then move focus there for keyboard and screen-reader users
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]:not(.card__link)');
    if (!a || a.id === 'pNextBig') return;
    const id = a.getAttribute('href').slice(1);
    if (!id || id.startsWith('/')) return;
    const t = id === 'main' ? $('#main') : document.getElementById(id);
    if (!t) return;
    e.preventDefault();
    t.scrollIntoView({ behavior: motion ? 'smooth' : 'auto', block: 'start' });
    history.replaceState(null, '', `#${id}`);
    const focusEl = id === 'main' ? t : t.querySelector('h1, h2') || t;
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

// work cards lean towards the pointer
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

/* ───────── start ───────── */
async function start() {
  applyMotion();
  buildStatic();
  wireHeader();
  wireProject();

  const loaderCount = $('#loaderCount');
  const setLoad = (v) => { loaderCount.textContent = String(Math.round(v * 100)).padStart(2, '0'); };
  try {
    await Promise.race([
      Promise.all(['560', '600', '700'].map((w) => document.fonts.load(`${w} 100px "Mona Sans"`))),
      new Promise((r) => setTimeout(r, 2500)),
    ]);
  } catch (e) { /* fonts are optional */ }

  const small = Math.min(innerWidth, innerHeight) < 700;
  const covers = [];
  for (let k = 0; k < N; k++) {
    covers.push(await composeCover(P[k], small ? 0.62 : 1));
    setLoad(((k + 1) / N) * 0.92);
  }
  // the grid and case studies use one 4:3 shape and the title sits under the cover, so no name on it
  for (let k = 0; k < N; k++) {
    const c = await composeCover({ ...P[k], shape: 'wide' }, small ? 0.62 : 1, { withLabel: false });
    coverURLs[k] = c.toDataURL('image/jpeg', 0.86);
  }
  buildWork();
  wireReveal();
  wireTilt();

  let scene = null;
  try {
    const { createScene } = await import('./scene.js');
    scene = createScene($('#gl'), { reduced: !motion, mobile: !finePointer });
    scene.setCovers(covers, P.map((p) => p.shape));
  } catch (err) {
    console.warn('WebGL unavailable, using the flat layout.', err);
    scene = null;
  }
  if (!scene) root.classList.add('no-gl');

  setLoad(1);
  root.classList.add('is-ready');
  let introStart = null;
  setTimeout(() => { root.classList.add('is-loaded'); introStart = performance.now(); }, 350);
  route(); // a shared case-study link opens straight away

  if (!scene) return;

  /* liquid + clicking cards in the spiral */
  const liquid = new Liquid();
  const blockers = 'a, button, dialog, input, .hero__content, .contact__content, .footer, .bar';
  let clock = 0;
  let hover = -1;
  let canPick = false;
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') {
      liquid.pointer(e.clientX, e.clientY, clock);
      hover = canPick && !e.target.closest(blockers) ? scene.pick(e.clientX, e.clientY) : -1;
      root.classList.toggle('over-card', hover >= 0);
    } else if (e.buttons || e.pressure > 0) {
      liquid.pointer(e.clientX, e.clientY, clock);
    }
  }, { passive: true });
  addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') liquid.release(); }, { passive: true });
  addEventListener('click', (e) => {
    if (!canPick || e.target.closest(blockers)) return;
    const k = scene.pick(e.clientX, e.clientY);
    if (k >= 0) showProject(k, { push: true });
  });

  /* size */
  const dprCap = () => Math.min(devicePixelRatio || 1, finePointer ? 1.75 : 1.5);
  const nameLines = () => (innerWidth < 700 ? [site.name.first, site.name.last] : [`${site.name.first} ${site.name.last}`]);
  let VW = innerWidth, VH = innerHeight;
  const slots = [$('#heroName'), $('#contactName')];
  const fitName = () => {
    const wpx = slots[0].clientWidth;
    const hpx = scene.buildName(nameLines(), wpx);
    slots.forEach((sl) => { sl.style.height = `${Math.round(hpx)}px`; });
  };
  const sizeAll = () => {
    VW = innerWidth; VH = innerHeight;
    scene.resize(VW, VH, dprCap());
    fitName();
    liquid.resize();
  };
  sizeAll();
  let rt;
  addEventListener('resize', () => {
    clearTimeout(rt);
    rt = setTimeout(() => { if (innerWidth !== VW || Math.abs(innerHeight - VH) > 140) sizeAll(); }, 150);
  });
  document.fonts?.ready.then(fitName);

  /* the loop: the canvas only draws while the hero or the contact screen shows through */
  const hero = $('#top');
  const contact = $('#contact');
  const bar = $('#bar');
  const navLinks = $$('#nav a');
  const sections = $$('main > section');
  const st = {
    time: 0, p: 0, spiralX: 0, spiralY: 0, radius: 1, spin: 0, spiralOn: true, shadowAlpha: 1,
    nameAlpha: 1, nameDrop: 0, negative: false, craftOn: false, craftQ: 0, hover: -1,
    inkA: { top: 0, bottom: 0, amp: 0, on: false }, inkB: { top: 0, amp: 0, on: false },
    liquid, liquidAlpha: 1,
  };
  const t0 = performance.now();
  let last = t0;
  let drift = 0;
  let sm = scrollY;
  let lean = 0;
  const heroStage = $('#heroStage'), contactStage = $('#contactStage');
  const heroSlot = $('#heroName'), contactSlot = $('#contactName');
  const liveCovers = new Set();
  const coverIO = new IntersectionObserver((ents) => ents.forEach((en) => {
    if (en.isIntersecting) liveCovers.add(en.target); else liveCovers.delete(en.target);
  }));
  $$('.card__frame img').forEach((i) => coverIO.observe(i));
  let lastActive = '';

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    clock = (now - t0) / 1000;

    // header: the theme of the section under it, the active link, a background once scrolled
    const probe = bar.offsetHeight / 2;
    const mid = VH * 0.38;
    let theme = 'light', active = '';
    for (const s of sections) {
      const r = s.getBoundingClientRect();
      if (r.top <= probe && r.bottom > probe) theme = s.dataset.theme || 'light';
      if (r.top <= mid && r.bottom > mid) active = s.id;
    }
    bar.dataset.theme = theme;
    bar.classList.toggle('is-scrolled', scrollY > 8);
    if (active !== lastActive) {
      lastActive = active;
      navLinks.forEach((a) => {
        if (a.getAttribute('href') === `#${active}`) a.setAttribute('aria-current', 'location');
        else a.removeAttribute('aria-current');
      });
    }

    // a smoothed scroll drives the spiral; its speed leans the cards into the motion
    const prevSm = sm;
    sm += (scrollY - sm) * (1 - Math.exp(-dt * 7));
    const vel = (sm - prevSm) / Math.max(dt, 1e-3);
    lean += ((motion ? clamp(vel * 0.00022, -0.3, 0.3) : 0) - lean) * (1 - Math.exp(-dt * 6));

    // work covers drift inside their prints as they pass
    if (motion) {
      for (const img of liveCovers) {
        const r = img.parentElement.getBoundingClientRect();
        img.style.setProperty('--py', `${(((r.top + r.height / 2) - VH / 2) / VH * -18).toFixed(1)}px`);
      }
    }

    const hr = hero.getBoundingClientRect();
    const cr = contact.getBoundingClientRect();
    const heroOn = hr.bottom > 0;
    const contactOn = cr.top < VH;
    canPick = !dlg().open && ((heroOn && hr.bottom > VH * 0.45) || cr.top < VH * 0.35);
    if ((!heroOn && !contactOn) || dlg().open) return;

    const intro = introStart == null ? 0 : motion ? easeOut((now - introStart) / 2400) : 1;
    if (motion) drift += dt * 0.05;
    const inContact = contactOn && !heroOn;

    // the spiral lives inside its stage, so it never crosses the text column
    const L = scene.layout;
    const stage = (inContact ? contactStage : heroStage).getBoundingClientRect();
    const slot = (inContact ? contactSlot : heroSlot).getBoundingClientRect();
    const wpp = L.worldPerPx;
    const half1 = (L.R + L.wide[0] / 2) / wpp;
    const room = stage.width + Math.max(0, VW - stage.right) * 0.9; // it may bleed off the far edge, never into the text
    const S = clamp(room / (2 * half1), 0.6, 1.15);
    const cxPx = stage.width >= 2 * half1 * S ? stage.left + stage.width / 2 : stage.left + half1 * S;
    st.scale = S;
    st.spiralX = (cxPx - VW / 2) * wpp;
    st.spiralY = (VH / 2 - (stage.top + stage.height / 2)) * wpp;
    st.nameRect = { x: slot.left, y: slot.top, w: slot.width, h: slot.height };
    st.nameDrop = 0;
    st.lean = lean;
    // stacked layouts: cards fade in below the text instead of rising behind it
    st.clipTop = VW <= 1000 ? stage.top - 24 : -1e5;

    if (inContact) {
      const prog = clamp((VH - cr.top) / Math.max(1, cr.height));
      st.negative = true;
      st.p = motion ? prog * 2.4 + drift : 0.4;
      st.shadowAlpha = 0;
      st.nameReveal = motion ? easeOut((VH - slot.top) / (slot.height * 1.6)) : 1;
    } else {
      st.negative = false;
      st.p = motion ? -0.45 + (sm / VH) * 1.2 + drift : 0;
      st.shadowAlpha = 1;
      st.nameReveal = motion ? easeOut(((now - (introStart ?? now)) / 1000 - 0.25) / 1.4) : 1;
    }
    if (motion) {
      st.p -= (1 - intro) * 5.5;
      st.radius = 0.35 + 0.65 * intro;
      st.spin = (1 - intro) * -1.2;
    } else {
      st.radius = 1;
      st.spin = 0;
    }
    st.hover = hover;
    st.time = clock;
    liquid.update(dt, clock, !motion);
    scene.update(st);
    scene.render();
  }
  requestAnimationFrame(frame);
}

start();
