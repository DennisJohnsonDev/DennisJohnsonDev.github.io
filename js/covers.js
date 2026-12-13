/*
 * Draws each project's cover on a 2D canvas at load time:
 * objects on pale grey paper, hard light from the upper left,
 * one yellow or cobalt touch, and the project's name written on it.
 */

const ACCENT = { yellow: '#FFD60A', cobalt: '#2B54FF' };
const FONT = '"Mona Sans", ui-sans-serif, system-ui, sans-serif';

const cache = new Map();
export function loadImage(src) {
  if (!cache.has(src)) {
    cache.set(src, new Promise((resolve) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    }));
  }
  return cache.get(src);
}

// bump SHOTS_VERSION after replacing a screenshot, so browsers fetch the new image straight away
const SHOTS_VERSION = 6;
export const shotSrc = (name) => `assets/shots/${name}.webp?v=${SHOTS_VERSION}`;

let grain;
function grainPattern(ctx) {
  if (!grain) {
    grain = document.createElement('canvas');
    grain.width = grain.height = 160;
    const g = grain.getContext('2d');
    const d = g.createImageData(160, 160);
    for (let i = 0; i < d.data.length; i += 4) {
      const v = Math.random() * 255;
      d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
      d.data[i + 3] = 10;
    }
    g.putImageData(d, 0, 0);
  }
  return ctx.createPattern(grain, 'repeat');
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function paper(ctx, w, h) {
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#F4F5F6');
  g.addColorStop(0.55, '#E3E5E8');
  g.addColorStop(1, '#D2D5D9');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  const r = ctx.createRadialGradient(w * 0.08, h * 0.02, 0, w * 0.08, h * 0.02, Math.max(w, h) * 0.95);
  r.addColorStop(0, 'rgba(255,255,255,0.75)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = r;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = grainPattern(ctx);
  ctx.fillRect(0, 0, w, h);
}

// Hard light from the upper left: shadows fall to the lower right.
function castShadow(ctx, draw, size, strength = 1) {
  ctx.save();
  ctx.shadowColor = `rgba(18,20,26,${0.30 * strength})`;
  ctx.shadowBlur = size * 0.10;
  ctx.shadowOffsetX = size * 0.10;
  ctx.shadowOffsetY = size * 0.13;
  draw();
  ctx.restore();
  ctx.save();
  ctx.shadowColor = `rgba(18,20,26,${0.22 * strength})`;
  ctx.shadowBlur = size * 0.025;
  ctx.shadowOffsetX = size * 0.02;
  ctx.shadowOffsetY = size * 0.025;
  draw();
  ctx.restore();
}

function drawCoverImage(ctx, img, x, y, w, h, alignTop = true) {
  if (!img) { ctx.fillStyle = '#1b1c20'; ctx.fillRect(x, y, w, h); return; }
  const s = Math.max(w / img.width, h / img.height);
  const iw = img.width * s, ih = img.height * s;
  ctx.drawImage(img, x + (w - iw) / 2, alignTop ? y : y + (h - ih) / 2, iw, ih);
}

function phone(ctx, img, cx, top, pw, opts = {}) {
  const bez = pw * 0.034;
  const sw = pw - bez * 2;
  const sh = sw / 0.46;
  const ph = sh + bez * 2;
  const x = cx - pw / 2, y = top;
  const r = pw * 0.15;
  castShadow(ctx, () => { rr(ctx, x, y, pw, ph, r); ctx.fillStyle = '#0c0c0e'; ctx.fill(); }, pw);
  // body
  const body = ctx.createLinearGradient(x, y, x + pw, y + ph);
  body.addColorStop(0, '#3a3b40');
  body.addColorStop(0.08, '#141518');
  body.addColorStop(1, '#050506');
  rr(ctx, x, y, pw, ph, r);
  ctx.fillStyle = body;
  ctx.fill();
  // screen
  ctx.save();
  rr(ctx, x + bez, y + bez, sw, sh, r - bez);
  ctx.clip();
  if (opts.paint) opts.paint(ctx, x + bez, y + bez, sw, sh);
  else drawCoverImage(ctx, img, x + bez, y + bez, sw, sh);
  // island
  rr(ctx, cx - sw * 0.16, y + bez + sw * 0.035, sw * 0.32, sw * 0.085, sw * 0.0425);
  ctx.fillStyle = '#000';
  ctx.fill();
  // glass glare, from the upper left
  const glare = ctx.createLinearGradient(x, y, x + pw * 0.9, y + ph * 0.5);
  glare.addColorStop(0, 'rgba(255,255,255,0.16)');
  glare.addColorStop(0.45, 'rgba(255,255,255,0.03)');
  glare.addColorStop(0.46, 'rgba(255,255,255,0)');
  ctx.fillStyle = glare;
  ctx.fillRect(x, y, pw, ph);
  ctx.restore();
  // rim light on the lit edge
  ctx.save();
  rr(ctx, x + 0.75, y + 0.75, pw - 1.5, ph - 1.5, r);
  const rim = ctx.createLinearGradient(x, y, x + pw * 0.6, y + ph * 0.4);
  rim.addColorStop(0, 'rgba(255,255,255,0.55)');
  rim.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.strokeStyle = rim;
  ctx.lineWidth = Math.max(1, pw * 0.006);
  ctx.stroke();
  ctx.restore();
  return { x, y, w: pw, h: ph };
}

function panel(ctx, img, cx, top, ph) {
  const aspect = img ? img.width / img.height : 0.48;
  const pw = ph * aspect;
  const x = cx - pw / 2;
  const r = pw * 0.025;
  castShadow(ctx, () => { rr(ctx, x, top, pw, ph, r); ctx.fillStyle = '#fff'; ctx.fill(); }, pw, 0.9);
  ctx.save();
  rr(ctx, x, top, pw, ph, r);
  ctx.clip();
  drawCoverImage(ctx, img, x, top, pw, ph);
  const sheen = ctx.createLinearGradient(x, top, x + pw, top + ph * 0.6);
  sheen.addColorStop(0, 'rgba(255,255,255,0.12)');
  sheen.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(x, top, pw, ph);
  ctx.restore();
}

function sphere(ctx, cx, cy, r, color) {
  // contact shadow, cast to the lower right
  ctx.save();
  ctx.filter = `blur(${r * 0.35}px)`;
  ctx.fillStyle = 'rgba(15,16,20,0.34)';
  ctx.beginPath();
  ctx.ellipse(cx + r * 0.75, cy + r * 0.9, r * 1.05, r * 0.42, 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  const g = ctx.createRadialGradient(cx - r * 0.4, cy - r * 0.45, r * 0.05, cx, cy, r * 1.05);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.16, color);
  g.addColorStop(0.75, color);
  g.addColorStop(1, shade(color, -0.45));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const f = (c) => Math.max(0, Math.min(255, Math.round(c + c * amt)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

function objectImage(ctx, img, cx, cy, size, rot = -0.14) {
  if (!img) return;
  const s = size / Math.max(img.width, img.height);
  const w = img.width * s, h = img.height * s;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  castShadow(ctx, () => ctx.drawImage(img, -w / 2, -h / 2, w, h), size, 0.85);
  ctx.drawImage(img, -w / 2, -h / 2, w, h);
  ctx.restore();
}

function label(ctx, text, w, h) {
  const size = Math.round(h * 0.074);
  ctx.save();
  ctx.font = `600 ${size}px ${FONT}`;
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${-size * 0.025}px`;
  ctx.fillStyle = '#0B0B0C';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(text, w * 0.05, h - h * 0.065);
  ctx.restore();
}

/* ---------- drawn illustrations ---------- */

function uiBars(ctx, x, y, w, h, dark) {
  ctx.fillStyle = dark ? '#121316' : '#F7F7F8';
  ctx.fillRect(x, y, w, h);
  const fg = dark ? 'rgba(255,255,255,0.13)' : 'rgba(10,10,12,0.08)';
  const strong = dark ? '#F2F2F3' : '#101114';
  ctx.fillStyle = strong;
  ctx.font = `700 ${w * 0.13}px ${FONT}`;
  ctx.fillText('Aa', x + w * 0.09, y + h * 0.17);
  for (let i = 0; i < 4; i++) {
    rr(ctx, x + w * 0.08, y + h * (0.24 + i * 0.15), w * 0.84, h * 0.12, w * 0.05);
    ctx.fillStyle = fg;
    ctx.fill();
    rr(ctx, x + w * 0.14, y + h * (0.27 + i * 0.15), w * 0.36, h * 0.022, h * 0.011);
    ctx.fillStyle = dark ? 'rgba(255,255,255,0.4)' : 'rgba(10,10,12,0.28)';
    ctx.fill();
  }
}

function themeCover(ctx, w, h, accent) {
  const pw = w * 0.36;
  const toggle = { x: 0, y: 0 };
  phone(ctx, null, w * 0.6, h * 0.1, pw, {
    paint(c, x, y, sw, sh) {
      uiBars(c, x, y, sw, sh, false);
      toggle.x = x + sw * 0.8; toggle.y = y + sh * 0.88;
      c.save();
      c.beginPath();
      c.arc(toggle.x, toggle.y, sh * 0.62, 0, Math.PI * 2);
      c.clip();
      uiBars(c, x, y, sw, sh, true);
      c.restore();
      // feathered ring at the reveal edge
      c.strokeStyle = 'rgba(255,255,255,0.18)';
      c.lineWidth = sw * 0.02;
      c.beginPath();
      c.arc(toggle.x, toggle.y, sh * 0.62, 0, Math.PI * 2);
      c.stroke();
      c.fillStyle = accent;
      c.beginPath();
      c.arc(toggle.x, toggle.y, sw * 0.085, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#0B0B0C';
      c.beginPath();
      c.arc(toggle.x, toggle.y, sw * 0.04, -Math.PI / 2, Math.PI / 2);
      c.fill();
    },
  });
}

function shareCover(ctx, w, h, accent, poster) {
  const pw = w * 0.36;
  phone(ctx, null, w * 0.62, h * 0.09, pw, {
    paint(c, x, y, sw, sh) {
      const g = c.createLinearGradient(x, y, x, y + sh);
      g.addColorStop(0, accent);
      g.addColorStop(1, '#0B0B0C');
      c.fillStyle = g;
      c.fillRect(x, y, sw, sh);
      for (let i = 0; i < 3; i++) {
        rr(c, x + sw * (0.06 + i * 0.3), y + sh * 0.06, sw * 0.27, sh * 0.006, sh * 0.003);
        c.fillStyle = i === 0 ? '#fff' : 'rgba(255,255,255,0.4)';
        c.fill();
      }
      const cw = sw * 0.74, ch = cw * 1.05;
      const cx = x + (sw - cw) / 2, cy = y + sh * 0.2;
      c.save();
      c.translate(cx + cw / 2, cy + ch / 2);
      c.rotate(-0.06);
      c.shadowColor = 'rgba(0,0,0,0.35)';
      c.shadowBlur = sw * 0.06;
      c.shadowOffsetY = sw * 0.03;
      rr(c, -cw / 2, -ch / 2, cw, ch, sw * 0.05);
      c.fillStyle = '#fff';
      c.fill();
      c.shadowColor = 'transparent';
      c.save();
      rr(c, -cw / 2 + sw * 0.03, -ch / 2 + sw * 0.03, cw - sw * 0.06, ch * 0.72, sw * 0.03);
      c.clip();
      drawCoverImage(c, poster, -cw / 2 + sw * 0.03, -ch / 2 + sw * 0.03, cw - sw * 0.06, ch * 0.72);
      c.restore();
      rr(c, -cw / 2 + sw * 0.06, ch / 2 - ch * 0.19, cw * 0.62, ch * 0.05, ch * 0.025);
      c.fillStyle = '#101114';
      c.fill();
      rr(c, -cw / 2 + sw * 0.06, ch / 2 - ch * 0.11, cw * 0.4, ch * 0.035, ch * 0.017);
      c.fillStyle = 'rgba(16,17,20,0.35)';
      c.fill();
      c.restore();
    },
  });
  // three share targets on the paper
  const rings = [['#F58529', '#DD2A7B'], ['#3B82F6', '#1E40AF'], ['#34D399', '#059669']];
  rings.forEach(([a, b], i) => {
    const cx = w * 0.2, cy = h * (0.22 + i * 0.19), r = w * 0.055;
    castShadow(ctx, () => { ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); }, r * 2, 0.8);
    const g = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    g.addColorStop(0, a);
    g.addColorStop(1, b);
    ctx.strokeStyle = g;
    ctx.lineWidth = r * 0.22;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.8, 0, Math.PI * 2);
    ctx.stroke();
  });
}

/* ---------- compose ---------- */

export async function composeCover(project, scale = 1, { withLabel = true } = {}) {
  const wide = project.shape !== 'square';
  const w = Math.round((wide ? 1024 : 820) * scale);
  const h = Math.round((wide ? 768 : 820) * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high'; // screenshots shrink a lot; keep their text crisp
  paper(ctx, w, h);

  const cover = project.cover || {};
  const accent = ACCENT[cover.accent] || null;
  const imgs = await Promise.all((cover.shots || []).map((s) => loadImage(shotSrc(s))));
  const obj = cover.object ? await loadImage(shotSrc(cover.object)) : null;

  if (accent && cover.layout !== 'theme' && cover.layout !== 'share') {
    sphere(ctx, w * (wide ? 0.16 : 0.18), h * (wide ? 0.5 : 0.52), w * (wide ? 0.05 : 0.06), accent);
  }
  if (obj) objectImage(ctx, obj, w * (wide ? 0.17 : 0.2), h * 0.42, w * (wide ? 0.2 : 0.24));

  if (cover.layout === 'phones') {
    const n = imgs.length;
    const pw = w * (wide ? [0.28, 0.25, 0.22][n - 1] : [0.36, 0.3, 0.26][n - 1]);
    const xs = wide
      ? [[0.6], [0.5, 0.77], [0.42, 0.65, 0.88]][n - 1]
      : [[0.6], [0.47, 0.78], [0.4, 0.62, 0.84]][n - 1];
    const tops = [[0.1], [0.16, 0.07], [0.19, 0.08, 0.2]][n - 1];
    imgs.forEach((img, i) => phone(ctx, img, w * xs[i], h * tops[i], pw));
  } else if (cover.layout === 'panels') {
    const n = imgs.length;
    const xs = [[0.6], [0.5, 0.76], [0.42, 0.64, 0.86]][n - 1];
    const tops = [[0.08], [0.12, 0.06], [0.14, 0.06, 0.16]][n - 1];
    imgs.forEach((img, i) => panel(ctx, img, w * xs[i], h * tops[i], h * 0.82));
  } else if (cover.layout === 'theme') {
    themeCover(ctx, w, h, accent || ACCENT.yellow);
  } else if (cover.layout === 'share') {
    const poster = await loadImage(shotSrc('ae-detail'));
    shareCover(ctx, w, h, accent || ACCENT.cobalt, poster);
  }

  if (withLabel) label(ctx, project.name, w, h);
  return canvas;
}

/* ---------- pre-drawn covers ----------
   tools/covers.html saves every cover as an image in assets/covers/ and writes
   js/covers-manifest.js with a key per cover. The site uses a saved image only while its
   key still matches the project's settings; otherwise it draws that cover itself. */

export const COVER_VERSION = 10; // bump when the drawing code above, or a screenshot it uses, changes

export function coverKey(project, variant) {
  const str = JSON.stringify([COVER_VERSION, variant, project.name, project.shape, project.cover]);
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(36);
}

// 'spiral': the labelled print in its own shape · 'wide': the 4:3 cover for the grid and prints
// 'hd': the same 4:3 cover at 1.5x, for the featured plates that fill the screen
export function drawCoverVariant(project, variant) {
  if (variant === 'spiral') return composeCover(project, 0.75);
  return composeCover({ ...project, shape: 'wide' }, variant === 'hd' ? 1.5 : 1, { withLabel: false });
}

export const coverFile = (id, variant) => `assets/covers/${id}${variant === 'spiral' ? '' : `-${variant}`}.webp`;
