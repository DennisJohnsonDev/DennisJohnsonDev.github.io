import { site } from './content.js';
import { composeCover, shotSrc } from './covers.js';
import { Liquid } from './liquid.js';

const $ = (s, r = document) => r.querySelector(s);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
const pad = (n) => String(n).padStart(2, '0');

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(pointer: fine)').matches;
const root = document.documentElement;
const P = site.projects;
const N = P.length;

/* ───────────── build the page from content.js ───────────── */

function h(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'html') e.innerHTML = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) if (kid != null) e.append(kid.nodeType ? kid : document.createTextNode(kid));
  return e;
}
const ext = (href) => /^https?:/.test(href) ? { target: '_blank', rel: 'noopener' } : {};

function buildDom() {
  const fullName = `${site.name.first} ${site.name.last}`;
  document.title = `${fullName} — ${site.role.replace(' — ', ', ')}`;
  $('#hudLine').textContent = site.intro;
  $('#hudCta').textContent = site.cta.label;
  $('#hudCta').href = site.cta.href;
  $('#h1').textContent = `${fullName}, ${site.role}`;
  $('#fallbackName').textContent = fullName;
  $('#loaderName').textContent = fullName;

  // work list
  $('#workCount').textContent = N;
  const list = $('#workList');
  P.forEach((p, k) => {
    list.append(h('li', {},
      h('button', { class: 'work__item', type: 'button', 'data-k': k, 'aria-label': `${p.name}, ${p.type}, ${p.year}` },
        h('span', { class: 'work__idx' }, pad(k + 1)),
        h('span', { class: 'work__name' }, p.name),
        h('span', { class: 'work__meta' }, `${p.type} · ${p.year}`),
        h('span', { class: 'work__open', 'aria-hidden': 'true' }, 'View'),
      )));
  });

  // craft list
  const cl = $('#craftList');
  site.crafts.forEach((c, i) => cl.append(h('li', { class: 'craft__item' },
    h('span', { class: 'craft__num' }, pad(i + 1)),
    h('span', { class: 'craft__name' }, c.name),
    h('span', { class: 'craft__line' }, c.line))));

  // the line we dive into
  const held = $('#heldText');
  held.setAttribute('aria-label', site.held.join(' ').replace(/[[\]]/g, ''));
  site.held.forEach((line) => {
    const span = h('span', { class: 'held__line', 'aria-hidden': 'true' });
    const m = line.match(/^(.*)\[(.)\](.*)$/);
    if (m) span.append(m[1], h('span', { class: 'held__target' }, m[2]), m[3]);
    else span.append(line);
    held.append(h('span', { class: 'held__mask' }, span));
  });

  // about
  const a = site.about;
  $('#about').append(h('div', { class: 'about' },
    h('p', { class: 'eyebrow reveal' }, 'About'),
    h('h2', { class: 'about__lead reveal', id: 'aboutTitle' }, a.lead),
    h('div', { class: 'about__grid' },
      h('figure', { class: 'about__photo reveal' },
        h('img', { src: a.photo.src, alt: a.photo.alt, width: 960, height: 1200, loading: 'lazy', decoding: 'async' }),
        h('figcaption', {}, h('strong', {}, a.award.title), a.award.detail)),
      h('div', { class: 'about__text' }, a.paragraphs.map((t) => h('p', { class: 'reveal' }, t)))),
    h('ul', { class: 'about__stats' }, a.stats.map((s) => h('li', { class: 'reveal' }, h('strong', {}, s.value), h('span', {}, s.label)))),
    h('div', { class: 'about__cols' },
      h('div', { class: 'reveal' }, h('h3', {}, 'Experience'),
        h('ol', { class: 'exp' }, a.experience.map((x) => h('li', {}, h('span', { class: 'exp__when' }, x.when), h('span', { class: 'exp__what' }, x.what), h('span', { class: 'exp__where' }, x.where))))),
      h('div', { class: 'reveal' }, h('h3', {}, 'Toolbox'),
        h('dl', { class: 'tools' }, a.toolbox.map((t) => [h('dt', {}, t.group), h('dd', {}, t.items)])))),
  ));

  // contact
  const links = [
    { label: 'Email', value: site.email, href: `mailto:${site.email}` },
    { label: 'Phone', value: site.phone.label, href: site.phone.href },
    { label: 'WhatsApp', value: 'Message me', href: site.whatsapp },
    ...site.links.map((l) => ({ label: l.label, value: l.value || l.href.replace(/^https?:\/\/(www\.)?/, ''), href: l.href })),
  ];
  $('#contactLine').textContent = site.close.line;
  const mail = $('#contactMail');
  mail.href = `mailto:${site.email}`;
  mail.textContent = site.email;
  const cl2 = $('#contactLinks');
  links.forEach((l) => cl2.append(h('li', {}, h('a', { href: l.href, ...ext(l.href), ...(l.href.endsWith('.pdf') ? { download: '' } : {}) },
    h('span', { class: 'cl__label' }, l.label), h('span', { class: 'cl__value' }, l.value)))));
  $('#contactFoot').prepend(`© ${new Date().getFullYear()} ${fullName} · ${site.location} · `);
}

/* ───────────── project window ───────────── */

const coverURLs = [];
let current = -1;
let lenis = null;

function openProject(k, opener) {
  const p = P[k];
  const d = $('#project');
  current = k;
  $('#pIdx').textContent = `${pad(k + 1)} / ${pad(N)}`;
  $('#pTitle').textContent = p.name;
  $('#pMeta').textContent = `${p.type} · ${p.year}`;
  $('#pRole').textContent = p.role || '';
  $('#pSummary').textContent = p.summary;
  const pts = $('#pPoints');
  pts.replaceChildren(...(p.points || []).map((t) => h('li', {}, t)));
  $('#pStack').replaceChildren(...(p.stack || []).map((t) => h('li', {}, t)));
  $('#pLinks').replaceChildren(...(p.links || []).map((l) => h('a', { class: 'pill', href: l.href, ...ext(l.href) }, l.label, h('span', { 'aria-hidden': 'true' }, ' ↗'))));
  $('#pNote').textContent = p.note || '';
  const cover = $('#pCover');
  cover.src = coverURLs[k] || '';
  cover.alt = `${p.name} cover`;
  const g = $('#pGallery');
  g.replaceChildren(...(p.shots || []).map((s) => h('figure', { class: `shot ${/^(org|wulflex|scribe)/.test(s) ? 'shot--panel' : /^xmas-home/.test(s) ? 'shot--wide' : ''}` },
    h('img', { src: shotSrc(s), alt: `${p.name} screen`, loading: 'lazy', decoding: 'async' }))));
  g.hidden = !(p.shots && p.shots.length);
  d.dataset.opener = opener == null || opener === '' ? '' : String(opener);
  if (!d.open) {
    d.showModal();
    lenis?.stop();
    root.classList.add('modal-open');
  }
  d.querySelector('.project__scroll').scrollTop = 0;
  $('#pClose').focus({ preventScroll: true });
}

function closeProject() {
  const d = $('#project');
  if (!d.open) return;
  d.classList.add('is-closing');
  setTimeout(() => { d.classList.remove('is-closing'); d.close(); }, reduced ? 0 : 260);
}

function wireProject() {
  const d = $('#project');
  $('#pClose').addEventListener('click', closeProject);
  $('#pPrev').addEventListener('click', () => openProject((current - 1 + N) % N));
  $('#pNext').addEventListener('click', () => openProject((current + 1) % N));
  d.addEventListener('cancel', (e) => { e.preventDefault(); closeProject(); });
  d.addEventListener('click', (e) => { if (e.target === d) closeProject(); });
  d.addEventListener('close', () => {
    lenis?.start();
    root.classList.remove('modal-open');
    const op = d.dataset.opener ? document.querySelector(`[data-k="${d.dataset.opener}"]`) : null;
    op?.focus({ preventScroll: true });
  });
}

/* ───────────── layout & scroll ───────────── */

const S = {};
let VH = innerHeight, VW = innerWidth;

function sizeSections() {
  const nC = site.crafts.length;
  $('#top').style.height = `${Math.round(VH * 1.6)}px`;
  $('#work').style.height = `${Math.round(VH * (N * 0.42 + 0.9))}px`;
  $('#craft').style.height = `${Math.round(VH * (1.1 + nC * 0.45))}px`;
  $('#held').style.height = `${Math.round(VH * 3.0)}px`;
  $('#contact').style.height = `${Math.round(VH * 2.4)}px`;
  root.style.setProperty('--vh', `${VH}px`);
  measure();
}

function measure() {
  for (const id of ['top', 'work', 'craft', 'held', 'about', 'contact']) {
    const e = document.getElementById(id);
    let y = 0, n = e;
    while (n) { y += n.offsetTop; n = n.offsetParent; }
    S[id] = { start: y, h: e.offsetHeight };
  }
  measureHeld();
}

let heldOrigin = { x: 0, y: 0, scale: 60 };
function measureHeld() {
  const wrap = $('#heldText');
  const t = $('.held__target', wrap);
  if (!t) return;
  const lines = [...wrap.querySelectorAll('.held__line')];
  const saved = lines.map((l) => l.style.transform);
  const savedWrap = wrap.style.transform;
  lines.forEach((l) => { l.style.transform = 'none'; });
  wrap.style.transform = 'none';
  const wr = wrap.getBoundingClientRect();
  const r = t.getBoundingClientRect();
  lines.forEach((l, i) => { l.style.transform = saved[i]; });
  wrap.style.transform = savedWrap;
  const cs = getComputedStyle(t);
  const c = document.createElement('canvas').getContext('2d');
  c.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  const m = c.measureText(t.textContent);
  const inkL = -m.actualBoundingBoxLeft, inkR = m.actualBoundingBoxRight;
  const stem = Math.max(2, inkR - inkL);
  heldOrigin = {
    x: r.left - wr.left + (inkL + inkR) / 2,
    y: r.top - wr.top + r.height * 0.55,
    scale: Math.max(VW, VH) / stem * 1.25,
  };
  wrap.style.transformOrigin = `${heldOrigin.x}px ${heldOrigin.y}px`;
}

const prog = (s, y) => clamp((y - s.start) / Math.max(1, s.h - VH));
const LEAD = 0.035;
const workToP = (wp) => clamp((wp - LEAD) / (1 - 2 * LEAD)) * (N - 1);
const pToScroll = (k) => S.work.start + (LEAD + (k / (N - 1)) * (1 - 2 * LEAD)) * (S.work.h - VH);

function scrollToY(y, immediate = false) {
  if (lenis) lenis.scrollTo(y, { immediate, duration: immediate ? 0 : 1.6, lock: false });
  else window.scrollTo({ top: y, behavior: reduced || immediate ? 'auto' : 'smooth' });
}

function anchorTarget(id) {
  switch (id) {
    case 'top': return 0;
    case 'work': return pToScroll(0);
    case 'craft': return S.craft.start + VH * 0.05;
    case 'about': return S.about.start - VH * 0.05;
    case 'contact': return S.contact.start + S.contact.h - VH;
    default: { const e = document.getElementById(id); return e ? e.getBoundingClientRect().top + scrollY : null; }
  }
}

/* ───────────── start ───────────── */

async function start() {
  buildDom();
  wireProject();

  const loaderCount = $('#loaderCount');
  const setLoad = (v) => { loaderCount.textContent = String(Math.round(v * 100)).padStart(2, '0'); };

  try {
    await Promise.race([
      Promise.all([
        document.fonts.load('560 100px "Mona Sans"'),
        document.fonts.load('600 100px "Mona Sans"'),
        document.fonts.load('800 100px "Mona Sans"'),
      ]),
      new Promise((r) => setTimeout(r, 3000)),
    ]);
  } catch (e) { /* fonts are optional */ }

  sizeSections();

  const small = Math.min(innerWidth, innerHeight) < 700;
  const covers = [];
  for (let k = 0; k < N; k++) {
    covers.push(await composeCover(P[k], small ? 0.62 : 1));
    setLoad((k + 1) / N * 0.9);
  }
  covers.forEach((c, k) => { coverURLs[k] = c.toDataURL('image/jpeg', 0.86); });

  let scene = null;
  try {
    const { createScene } = await import('./scene.js');
    const canvas = $('#gl');
    scene = createScene(canvas, { reduced, mobile: !finePointer });
    scene.setCovers(covers, P.map((p) => p.shape));
  } catch (err) {
    console.warn('WebGL unavailable, using the flat layout.', err);
    scene = null;
  }

  if (!scene) {
    root.classList.add('no-gl');
    const grid = $('#workGrid');
    P.forEach((p, k) => grid.append(h('button', { class: 'wg__item', type: 'button', 'data-k': k },
      h('img', { src: coverURLs[k], alt: '' }), h('span', {}, p.name), h('small', {}, `${p.type} · ${p.year}`))));
  }

  /* lenis smooth scroll */
  if (!reduced && window.Lenis) {
    lenis = new window.Lenis({ lerp: 0.085, smoothWheel: true, wheelMultiplier: 0.95, syncTouch: false });
  }

  /* anchors */
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href').slice(1);
    const y = anchorTarget(id);
    if (y == null) return;
    e.preventDefault();
    scrollToY(y);
  });

  /* work list */
  let activeK = 0;
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-k]');
    if (!b || b.closest('dialog')) return;
    const k = +b.dataset.k;
    if (b.classList.contains('wg__item') || k === activeK) openProject(k, k);
    else scrollToY(pToScroll(k));
  });
  $('#wmOpen').addEventListener('click', () => openProject(activeK, ''));

  /* pointer → liquid, cursor, hover */
  const liquid = new Liquid();
  const cursor = $('#cursor');
  const cur = { x: innerWidth / 2, y: innerHeight / 2, tx: innerWidth / 2, ty: innerHeight / 2, scale: 1 };
  let hover = -1;
  let overUI = false;
  let clock = 0;
  let spiralInteractive = false;

  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') {
      liquid.pointer(e.clientX, e.clientY, clock);
      cur.tx = e.clientX; cur.ty = e.clientY;
      root.classList.add('has-cursor');
      overUI = !!e.target.closest('a, button, [role="button"], dialog');
      hover = scene && !overUI && spiralInteractive ? scene.pick(e.clientX, e.clientY) : -1;
      root.classList.toggle('is-hovering', hover >= 0 || overUI);
      cursor.classList.toggle('is-view', hover >= 0);
    } else if (e.pointerType === 'touch' || e.pointerType === 'pen') {
      if (e.buttons || e.pressure > 0) liquid.pointer(e.clientX, e.clientY, clock);
    }
  }, { passive: true });
  addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') liquid.release(); }, { passive: true });
  addEventListener('pointercancel', () => liquid.release(), { passive: true });
  document.addEventListener('mouseleave', () => root.classList.remove('has-cursor'));

  addEventListener('click', (e) => {
    if (!scene || !spiralInteractive) return;
    if (e.target.closest('a, button, dialog, input, [data-k]')) return;
    const k = scene.pick(e.clientX, e.clientY);
    if (k >= 0) openProject(k, '');
  });

  /* resize */
  let rt;
  const onResize = () => {
    clearTimeout(rt);
    rt = setTimeout(() => {
      const wChanged = innerWidth !== VW;
      if (wChanged || Math.abs(innerHeight - VH) > 140) {
        VW = innerWidth; VH = innerHeight;
        sizeSections();
        lenis?.resize();
      } else measure();
      liquid.resize();
      craftItemH = 0;
      if (scene) {
        scene.resize(innerWidth, innerHeight, dprCap());
        scene.buildName(nameLines());
      }
    }, 120);
  };
  addEventListener('resize', onResize);
  new ResizeObserver(() => measure()).observe($('#about'));

  const dprCap = () => Math.min(devicePixelRatio || 1, finePointer ? 1.75 : 1.5);
  const nameLines = () => (innerWidth / innerHeight < 0.9 ? [site.name.first, site.name.last] : [`${site.name.first} ${site.name.last}`]);
  if (scene) {
    $('#gl').style.height = '100%';
    scene.resize(innerWidth, innerHeight, dprCap());
    scene.buildName(nameLines());
  }

  /* reveal on scroll (about) */
  const io = new IntersectionObserver((ents) => ents.forEach((en) => {
    if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
  }), { rootMargin: '0px 0px -12% 0px' });
  document.querySelectorAll('.reveal').forEach((e) => io.observe(e));

  /* ───── the loop ───── */
  const workItems = [...document.querySelectorAll('.work__item')];
  const craftItems = [...document.querySelectorAll('.craft__item')];
  const craftList = $('#craftList');
  const craftCaption = $('#craftCaption');
  const hud = $('#hud');
  const heldWrap = $('#heldText');
  const heldLines = [...document.querySelectorAll('.held__line')];
  const flood = $('#heldFlood');
  const wm = { idx: $('#wmIdx'), name: $('#wmName'), meta: $('#wmMeta') };
  const workBox = $('#workBox');
  const contactPin = $('#contactPin');
  const topPin = $('#topPin');

  setLoad(1);
  const t0 = performance.now();
  root.classList.add('is-ready');
  let introStart = null;
  setTimeout(() => { root.classList.add('is-loaded'); introStart = performance.now(); }, reduced ? 0 : 450);

  let last = performance.now();
  let lastActive = -1, lastCraft = -1;
  let craftItemH = 0;
  const st = {
    time: 0, p: 0, spiralX: 0, spiralY: 0, radius: 1, spin: 0, spiralOn: true, shadowAlpha: 1,
    nameAlpha: 1, nameDrop: 0, negative: false, craftOn: false, craftQ: 0, hover: -1,
    inkA: { top: 0, bottom: 0, amp: 0, on: false }, inkB: { top: 0, amp: 0, on: false },
    liquid, liquidAlpha: 1,
  };

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    clock = (now - t0) / 1000;
    lenis?.raf(now);
    const y = lenis ? lenis.scroll : scrollY;
    const vel = lenis ? lenis.velocity : 0;

    const heroP = prog(S.top, y);
    const workP = prog(S.work, y);
    const craftP = prog(S.craft, y);
    const heldP = prog(S.held, y);
    const contactP = prog(S.contact, y);
    const intro = introStart == null ? 0 : reduced ? 1 : easeOut((now - introStart) / 2600);

    // ink regions (the dark room and the closing tide)
    const ampBase = Math.min(30, VW * 0.03) * (1 + Math.min(1.4, Math.abs(vel) / 40));
    const aTop = S.craft.start - y, aBot = S.held.start + S.held.h - y;
    st.inkA.top = aTop; st.inkA.bottom = aBot;
    st.inkA.amp = ampBase * smooth(0, 160, aTop);
    st.inkA.on = aTop < VH + 60 && aBot > -60;
    const bTop = S.contact.start - y;
    st.inkB.top = bTop;
    st.inkB.amp = ampBase * smooth(0, 160, bTop);
    st.inkB.on = bTop < VH + 60;
    st.negative = bTop <= 0;

    // spiral
    let p;
    if (st.negative) {
      const inT = smooth(0, 0.6, contactP);
      p = 1.5 + contactP * 2.2 - (1 - inT) * 6;
      st.spiralX = 0;
      st.nameDrop = 1 - smooth(0.2, 0.75, contactP);
      st.nameAlpha = 1;
      st.spiralOn = true;
      st.shadowAlpha = 0;
    } else {
      if (y < S.work.start) p = -0.45 + heroP * 0.45;
      else if (y < S.craft.start) p = workToP(workP);
      else p = (N - 1) + (y - S.craft.start) / VH * 1.4;
      st.spiralX = 1.5 * smooth(0.3, 1, heroP);
      st.nameDrop = smooth(0.35, 0.95, heroP);
      st.nameAlpha = 1 - smooth(0.75, 1, heroP);
      st.spiralOn = aTop > -2 && y < S.held.start + VH;
      st.shadowAlpha = 1;
    }
    if (!reduced) {
      p -= (1 - intro) * 5.5;
      st.radius = 0.35 + 0.65 * intro;
      st.spin = (1 - intro) * -1.2;
      st.nameDrop = Math.max(st.nameDrop, 1 - easeOut(((now - (introStart ?? now)) / 1000 - 0.35) / 1.4));
    }
    st.p = p;
    st.hover = hover;
    st.time = clock;
    spiralInteractive = st.spiralOn && (y < S.craft.start - VH * 0.5 || st.negative);

    // craft room
    st.craftOn = aTop < VH && aBot > 0 && y < S.held.start + VH * 0.2;
    st.craftQ = (y - S.craft.start) / VH * 1.35;

    // liquid
    liquid.update(dt, clock, reduced);
    const aboutEnd = S.about.start + S.about.h;
    const reading = smooth(S.about.start - VH * 0.55, S.about.start - VH * 0.05, y) * (1 - smooth(aboutEnd - VH * 1.1, aboutEnd - VH * 0.6, y));
    st.liquidAlpha = 1 - reading;
    root.classList.toggle('in-about', reading > 0.5);

    /* DOM: work */
    const k = ((Math.round(p) % N) + N) % N;
    const inWork = y >= S.work.start - VH * 0.3 && y < S.craft.start;
    workBox.style.opacity = String(smooth(S.work.start - VH * 0.95, S.work.start - VH * 0.4, y) * (1 - smooth(S.craft.start - VH * 1.05, S.craft.start - VH * 0.7, y)));
    root.classList.toggle('in-work', inWork);
    if (k !== lastActive) {
      lastActive = k;
      activeK = k;
      workItems.forEach((b, i) => {
        b.classList.toggle('is-active', i === k);
        if (i === k) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
      });
      wm.idx.textContent = `${pad(k + 1)} / ${pad(N)}`;
      wm.name.textContent = P[k].name;
      wm.meta.textContent = `${P[k].type} · ${P[k].year}`;
    }
    topPin.style.opacity = String(1 - smooth(0.2, 0.7, heroP));

    /* DOM: craft */
    const nC = craftItems.length;
    const f = clamp(craftP * (nC - 0.2) - 0.25, 0, nC - 1);
    if (!craftItemH) craftItemH = craftItems.length > 1 ? craftItems[1].offsetTop - craftItems[0].offsetTop : 100;
    craftList.style.transform = `translate3d(0, ${(-(f + 0.5) * craftItemH).toFixed(1)}px, 0)`;
    const ci = Math.round(f);
    craftItems.forEach((e, i) => {
      const d = Math.abs(i - f);
      e.style.opacity = String(Math.max(0, d < 1 ? 1 - d * 0.78 : 0.22 - (d - 1) * 0.09));
      e.classList.toggle('is-active', i === ci);
    });
    if (ci !== lastCraft) {
      lastCraft = ci;
      craftCaption.classList.remove('is-in');
      void craftCaption.offsetWidth;
      craftCaption.textContent = site.crafts[ci].line;
      craftCaption.classList.add('is-in');
    }

    /* DOM: held zoom */
    const rise = smooth(0.0, 0.14, heldP);
    heldWrap.classList.toggle('is-open', rise > 0.999);
    heldLines.forEach((l, i) => { l.style.transform = `translate3d(0, ${((1 - smooth(i * 0.25, 1, rise)) * 105).toFixed(2)}%, 0)`; });
    // Once the letter fills the screen, the canvas turns to paper under it and the
    // letter fades away, so the hand-off to About has no seam.
    let floodA = 0, textA = 1, covered;
    if (reduced) {
      heldWrap.style.transform = 'none';
      floodA = smooth(0.45, 0.6, heldP) * (1 - smooth(0.64, 0.74, heldP));
      covered = heldP > 0.62;
      textA = 1 - smooth(0.6, 0.62, heldP);
    } else {
      const z = smooth(0.26, 0.9, heldP);
      const s = Math.exp(Math.pow(z, 2.1) * Math.log(heldOrigin.scale));
      heldWrap.style.transform = s > 1.0005 ? `scale(${s.toFixed(4)})` : 'none';
      covered = heldP > 0.87;
      textA = 1 - smooth(0.88, 0.95, heldP);
    }
    heldWrap.style.opacity = String(textA);
    flood.style.opacity = String(floodA);
    if (covered && y >= S.held.start) st.inkA.on = false;
    const paperCover = (covered && y >= S.held.start) || floodA > 0.5;

    /* DOM: contact */
    contactPin.style.opacity = String(smooth(0.12, 0.45, contactP) * (st.negative ? 1 : 0));
    root.classList.toggle('in-close', st.negative && contactP > 0.1);

    /* theme of the HUD and cursor: dark when over ink */
    const darkAt = (py) => st.negative || (st.inkA.on && py > aTop + 4 && py < aBot && !paperCover);
    hud.classList.toggle('is-dark', darkAt(34));
    cursor.classList.toggle('is-dark', darkAt(cur.y));

    /* cursor */
    const a = 1 - Math.exp(-dt * 30);
    cur.x += (cur.tx - cur.x) * a;
    cur.y += (cur.ty - cur.y) * a;
    cursor.style.transform = `translate3d(${cur.x.toFixed(1)}px, ${cur.y.toFixed(1)}px, 0)`;

    if (scene) {
      scene.update(st);
      scene.render();
    }
  }
  requestAnimationFrame(frame);

  // when fonts settle late, re-measure the zoom origin
  document.fonts?.ready.then(() => { measure(); if (scene) scene.buildName(nameLines()); });
}

start();
