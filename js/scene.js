/*
 * One canvas: paper + liquid background, the spiral of covers with
 * their shadows, the name the cards pass through, the dark room's
 * liquid edge, and the folding cards over a mirror floor.
 */
import * as THREE from 'three';
import { LIQUID_POINTS } from './liquid.js';

THREE.ColorManagement.enabled = false;

const N_LIQ = LIQUID_POINTS;

/* ---------- shared GLSL ---------- */

const MASK = /* glsl */ `
uniform vec2 uRes;
uniform float uDpr;
uniform float uTime;
uniform vec4 uInkA; // top, bottom, amp, active   (css px, y down)
uniform vec4 uInkB; // top, -, amp, active
uniform float uClipTop; // css px: the 3D stage's soft top edge (stacked layouts)
float hash2(vec2 p) { return fract(sin(dot(p, vec2(41.31, 289.17))) * 15731.743); }
float clipFade(vec2 c) { return smoothstep(uClipTop, uClipTop + 64.0, c.y); }
float waveEdge(float x, float top, float amp, float t) {
  return top + amp * (0.55 * sin(x * 0.0062 + t * 1.7) + 0.3 * sin(x * 0.0147 - t * 2.3) + 0.15 * sin(x * 0.031 + t * 3.1));
}
vec2 cssCoord() { return vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uDpr; }
float inkMask(vec2 c, float aa) {
  float m = 0.0;
  if (uInkA.w > 0.5) {
    float e = waveEdge(c.x, uInkA.x, uInkA.z, uTime);
    m = max(m, smoothstep(e - aa, e + aa, c.y) * (1.0 - smoothstep(uInkA.y - aa, uInkA.y + aa, c.y)));
  }
  if (uInkB.w > 0.5) {
    float e = waveEdge(c.x, uInkB.x, uInkB.z, uTime + 2.7);
    m = max(m, smoothstep(e - aa, e + aa, c.y));
  }
  return m;
}
`;

const BG_VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const BG_FRAG = /* glsl */ `
precision highp float;
${MASK}
uniform vec3 uPaper;
uniform vec3 uPaperDark;
uniform vec3 uInk;
uniform float uNeg;
uniform vec2 uPts[${N_LIQ}];
uniform float uRad[${N_LIQ}];
uniform vec4 uBox;
uniform float uLiquid;
uniform float uFloor;
varying vec2 vUv;

float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

float sdSeg(vec2 p, vec2 a, vec2 b, float ra, float rb) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-3), 0.0, 1.0);
  return length(pa - ba * h) - mix(ra, rb, h);
}
float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }
float liquid(vec2 p) {
  float d = 1e4;
  for (int i = 0; i < ${N_LIQ - 1}; i++) d = smin(d, sdSeg(p, uPts[i], uPts[i + 1], uRad[i], uRad[i + 1]), 16.0);
  d += sin(p.x * 0.043 + uTime * 1.3) * sin(p.y * 0.05 - uTime * 1.1) * 1.8;
  return d;
}

vec3 paperColor(vec2 c) {
  vec2 q = c / uRes * uDpr;                  // 0..1, y down
  float l = 1.0 - clamp(length((q - vec2(-0.05, -0.12)) * vec2(uRes.x / uRes.y, 1.0)) * 0.55, 0.0, 1.0);
  vec3 col = mix(uPaperDark, uPaper, smoothstep(0.05, 0.95, l));
  col += (hash(floor(gl_FragCoord.xy)) - 0.5) * 0.016;
  return col;
}
vec3 inkColor(vec2 c) {
  vec2 q = c / uRes * uDpr;
  vec3 col = uInk + vec3(0.03) * smoothstep(0.9, 0.0, length((q - vec2(0.5, -0.2)) * vec2(uRes.x / uRes.y, 1.0)));
  if (uFloor > 0.0) {
    float below = c.y - uFloor;
    col += vec3(0.05) * exp(-abs(below) / 3.0) * step(0.0, below + 3.0);     // the horizon line
    col += vec3(0.022) * step(0.0, below) * exp(-below / 260.0);              // the mirror floor
  }
  col += (hash(floor(gl_FragCoord.xy) + 7.0) - 0.5) * 0.012;
  return col;
}

void main() {
  vec2 c = cssCoord();
  float dark = max(inkMask(c, 0.8), uNeg);
  vec3 col = dark < 0.001 ? paperColor(c) : dark > 0.999 ? inkColor(c) : mix(paperColor(c), inkColor(c), dark);

  if (uLiquid > 0.001 && c.x > uBox.x && c.x < uBox.z && c.y > uBox.y && c.y < uBox.w) {
    // soft shadow on the paper, to the lower right
    float ds = liquid(c - vec2(13.0, 17.0));
    col *= 1.0 - (1.0 - dark) * 0.17 * uLiquid * (1.0 - smoothstep(-12.0, 30.0, ds));

    float d = liquid(c);
    if (d < 2.0) {
      float e = 1.2;
      vec2 g = vec2(liquid(c + vec2(e, 0.0)) - liquid(c - vec2(e, 0.0)),
                    liquid(c + vec2(0.0, e)) - liquid(c - vec2(0.0, e))) / (2.0 * e);
      float R = 24.0;
      float t = clamp(-d / R, 0.0, 1.0);
      float z = sqrt(max(1.0 - (1.0 - t) * (1.0 - t), 0.0));
      float slope = (1.0 - t) / max(z, 0.06);
      vec3 n = normalize(vec3(g.x * slope, -g.y * slope, 1.0));
      vec3 V = vec3(0.0, 0.0, 1.0);
      vec3 Rv = reflect(-V, n);
      vec3 L = normalize(vec3(-0.55, 0.65, 0.55));
      float softbox = smoothstep(0.80, 0.97, dot(Rv, normalize(vec3(-0.42, 0.55, 0.72))));
      float strip = smoothstep(0.93, 0.995, dot(Rv, normalize(vec3(0.62, 0.2, 0.76)))) * 0.35;
      float rim = smoothstep(0.55, 1.0, dot(Rv, normalize(vec3(0.6, -0.55, 0.5)))) * 0.22;
      float fres = pow(1.0 - max(n.z, 0.0), 3.0);
      float spec = pow(max(dot(Rv, L), 0.0), 140.0);

      vec3 black = vec3(0.014) + vec3(0.95) * softbox + vec3(0.8) * strip + vec3(0.6) * rim + fres * 0.07 + spec * 1.2;
      float diff = dot(n, L) * 0.5 + 0.5;
      vec3 white = vec3(0.80) + vec3(0.17) * diff - fres * 0.32 + softbox * 0.18 + spec * 0.5;
      vec3 lc = mix(black, clamp(white, 0.0, 1.0), dark);
      float a = (1.0 - smoothstep(-0.9, 0.9, d)) * uLiquid;
      col = mix(col, lc, a);
    }
  }
  gl_FragColor = vec4(col, 1.0);
}
`;

const CARD_VERT = /* glsl */ `
uniform vec2 uSize;
uniform float uBend;
varying vec2 vUv;
varying vec3 vN;
varying vec3 vView;
varying float vWorldY;
void main() {
  float X = position.x * uSize.x;
  vec3 p = vec3(position.xy, -uBend * X * X);
  vec4 wp = modelMatrix * vec4(p, 1.0);
  vWorldY = wp.y;
  vec4 mv = viewMatrix * wp;
  vView = mv.xyz;
  vN = normalize(normalMatrix * vec3(2.0 * uBend * X * uSize.x, 0.0, 1.0));
  vUv = uv;
  gl_Position = projectionMatrix * mv;
}
`;

const CARD_FRAG = /* glsl */ `
precision highp float;
${MASK}
uniform sampler2D uTex;
uniform vec2 uSize;
uniform float uMaskMode;
uniform float uOpacity;
uniform vec3 uFogColor;
uniform vec2 uFog;
uniform float uFogAmt;
uniform float uReflect;
uniform float uFloorY;
uniform float uHover;
uniform vec3 uBack;
varying vec2 vUv;
varying vec3 vN;
varying vec3 vView;
varying float vWorldY;
void main() {
  if (uMaskMode < 1.5 && clipFade(cssCoord()) < 0.5) discard; // clean edge: no stray speckles above the stage
  if (uMaskMode > 0.5) {
    float m = inkMask(cssCoord(), 0.5);
    if (uMaskMode < 1.5 && m > 0.5) discard;
    if (uMaskMode > 1.5 && m < 0.5) discard;
  }
  vec3 n = normalize(vN);
  if (!gl_FrontFacing) n = -n;
  vec3 V = normalize(-vView);
  vec3 L = normalize(vec3(-0.55, 0.7, 0.6));
  float ndl = max(dot(n, L), 0.0);

  float bw = 0.03 * min(uSize.x, uSize.y);
  vec2 q = vUv * uSize;
  float inner = step(bw, q.x) * step(bw, q.y) * step(q.x, uSize.x - bw) * step(q.y, uSize.y - bw);
  vec3 col;
  if (gl_FrontFacing) {
    vec3 tex = texture2D(uTex, (q - bw) / (uSize - 2.0 * bw)).rgb;
    col = mix(vec3(0.972, 0.97, 0.962), tex, inner);
  } else {
    // the back of the print: paper, with the picture faintly showing through
    vec2 bq = vec2(uSize.x - q.x, q.y);
    vec3 tex = texture2D(uTex, (bq - bw) / (uSize - 2.0 * bw)).rgb;
    float g = dot(tex, vec3(0.299, 0.587, 0.114));
    col = mix(uBack, vec3(g * 0.9 + 0.1), 0.13 * inner);
  }
  col *= 0.80 + 0.30 * ndl;
  vec3 H = normalize(L + V);
  col += pow(max(dot(n, H), 0.0), 36.0) * 0.09;
  col += uHover * 0.05;
  float f = clamp((-vView.z - uFog.x) / (uFog.y - uFog.x), 0.0, 1.0);
  col = mix(col, uFogColor, f * uFogAmt);
  float a = uOpacity;
  if (uReflect > 0.5) a *= 0.26 * (1.0 - smoothstep(0.0, 1.5, uFloorY - vWorldY));
  gl_FragColor = vec4(col, a);
}
`;

const QUAD_VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;

const SHADOW_FRAG = /* glsl */ `
precision highp float;
${MASK}
uniform vec2 uSize;
uniform float uSoft;
uniform float uOpacity;
varying vec2 vUv;
float sdBox(vec2 p, vec2 b) { vec2 d = abs(p) - b; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); }
void main() {
  if (inkMask(cssCoord(), 0.5) > 0.5) discard;
  vec2 p = (vUv - 0.5) * uSize;
  float d = sdBox(p, uSize * 0.5 - vec2(uSoft));
  float a = (1.0 - smoothstep(-uSoft, uSoft, d)) * uOpacity * clipFade(cssCoord());
  gl_FragColor = vec4(0.09, 0.1, 0.13, a);
}
`;

const NAME_FRAG = /* glsl */ `
precision highp float;
${MASK}
uniform sampler2D uTex;
uniform vec3 uColor;
uniform float uOpacity;
uniform float uMaskMode;
uniform float uClip;
varying vec2 vUv;
void main() {
  if (vUv.y > uClip) discard;
  if (uMaskMode > 0.5 && inkMask(cssCoord(), 0.5) > 0.5) discard;
  float a = texture2D(uTex, vUv).a * uOpacity;
  if (a < 0.004) discard;
  gl_FragColor = vec4(uColor, a);
}
`;

/* ---------- scene ---------- */

export function createScene(canvas, { reduced, mobile }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.setClearColor(0xecedef, 1);
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 120);

  const shared = {
    uRes: { value: new THREE.Vector2(1, 1) },
    uDpr: { value: 1 },
    uTime: { value: 0 },
    uInkA: { value: new THREE.Vector4(0, 0, 0, 0) },
    uInkB: { value: new THREE.Vector4(0, 0, 0, 0) },
    uClipTop: { value: -1e5 },
  };

  // background: paper, ink, liquid
  const liquidPts = [];
  for (let i = 0; i < N_LIQ; i++) liquidPts.push(new THREE.Vector2());
  // the background has its own resolution: it is soft by nature, so it stays at a modest
  // pixel ratio while covers, type and the name draw sharp at the screen's own (see render)
  const bgRes = { value: new THREE.Vector2(1, 1) };
  const bgDpr = { value: 1 };
  const bgMat = new THREE.ShaderMaterial({
    vertexShader: BG_VERT,
    fragmentShader: BG_FRAG,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      ...shared,
      uRes: bgRes,
      uDpr: bgDpr,
      uPaper: { value: new THREE.Color('#F3F4F5') },
      uPaperDark: { value: new THREE.Color('#D9DBDE') },
      uInk: { value: new THREE.Color('#0A0A0B') },
      uNeg: { value: 0 },
      uPts: { value: liquidPts },
      uRad: { value: new Float32Array(N_LIQ) },
      uBox: { value: new THREE.Vector4() },
      uLiquid: { value: 1 },
      uFloor: { value: -1 },
    },
  });
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bgMat);
  bg.frustumCulled = false;
  bg.renderOrder = -10;
  scene.add(bg);
  const bgScene = new THREE.Scene();
  const bgTarget = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false, stencilBuffer: false });
  bgTarget.texture.colorSpace = THREE.NoColorSpace;
  const bgCopy = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    vertexShader: BG_VERT,
    fragmentShader: 'uniform sampler2D uTex; varying vec2 vUv; void main() { gl_FragColor = texture2D(uTex, vUv); }',
    uniforms: { uTex: { value: bgTarget.texture } },
    depthTest: false,
    depthWrite: false,
  }));
  bgCopy.frustumCulled = false;
  bgCopy.renderOrder = -10;
  let split = false;
  // dprBg below dpr: draw the background into its own smaller buffer and stretch it in
  function setResolution(w, h, dpr, dprBg) {
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    shared.uRes.value.set(w * dpr, h * dpr);
    shared.uDpr.value = dpr;
    const next = dprBg < dpr - 0.01;
    const bw = next ? Math.round(w * dprBg) : w * dpr, bh = next ? Math.round(h * dprBg) : h * dpr;
    bgRes.value.set(bw, bh);
    bgDpr.value = next ? bw / w : dpr;
    if (next) bgTarget.setSize(bw, bh);
    if (next !== split) {
      split = next;
      if (split) { bgScene.add(bg); scene.add(bgCopy); } else { scene.remove(bgCopy); scene.add(bg); }
    }
  }

  const planeGeo = new THREE.PlaneGeometry(1, 1, 24, 1);
  const quadGeo = new THREE.PlaneGeometry(1, 1);
  let textures = [];
  let shapes = [];

  function cardMaterial(maskMode, reflect = false) {
    return new THREE.ShaderMaterial({
      vertexShader: CARD_VERT,
      fragmentShader: CARD_FRAG,
      side: THREE.DoubleSide,
      transparent: reflect,
      depthWrite: !reflect,
      uniforms: {
        ...shared,
        uTex: { value: null },
        uSize: { value: new THREE.Vector2(1, 1) },
        uBend: { value: 0.12 },
        uMaskMode: { value: maskMode },
        uOpacity: { value: 1 },
        uFogColor: { value: new THREE.Color('#E6E7EA') },
        uFog: { value: new THREE.Vector2(10, 16) },
        uFogAmt: { value: 0.38 },
        uReflect: { value: reflect ? 1 : 0 },
        uFloorY: { value: -1.6 },
        uHover: { value: 0 },
        uBack: { value: new THREE.Color(0.915, 0.918, 0.922) },
      },
    });
  }

  // spiral pool
  const POOL = mobile ? 20 : 18;
  const spiral = [];
  const shadows = [];
  for (let s = 0; s < POOL; s++) {
    const m = new THREE.Mesh(planeGeo, cardMaterial(1));
    m.rotation.order = 'YXZ';
    m.renderOrder = 2;
    m.userData.project = -1;
    scene.add(m);
    spiral.push(m);
    const sh = new THREE.Mesh(quadGeo, new THREE.ShaderMaterial({
      vertexShader: QUAD_VERT,
      fragmentShader: SHADOW_FRAG,
      transparent: true,
      depthTest: true,
      depthWrite: false,
      uniforms: { ...shared, uSize: { value: new THREE.Vector2(1, 1) }, uSoft: { value: 0.1 }, uOpacity: { value: 0.2 } },
    }));
    sh.renderOrder = 0;
    scene.add(sh);
    shadows.push(sh);
  }

  // craft room: folding cards and their reflections
  const CRAFT = 9;
  const craft = [];
  const craftRef = [];
  for (let s = 0; s < CRAFT; s++) {
    const m = new THREE.Mesh(planeGeo, cardMaterial(2));
    m.renderOrder = 3;
    m.material.uniforms.uFogAmt.value = 0.55;
    m.material.uniforms.uFogColor.value = new THREE.Color('#0A0A0B');
    m.material.uniforms.uBend.value = 0;
    scene.add(m);
    craft.push(m);
    const r = new THREE.Mesh(planeGeo, cardMaterial(2, true));
    r.renderOrder = 1;
    r.material.uniforms.uFogAmt.value = 0.55;
    r.material.uniforms.uFogColor.value = new THREE.Color('#0A0A0B');
    r.material.uniforms.uBend.value = 0;
    scene.add(r);
    craftRef.push(r);
  }

  // the name
  const nameMat = new THREE.ShaderMaterial({
    vertexShader: QUAD_VERT,
    fragmentShader: NAME_FRAG,
    transparent: true,
    depthTest: true,
    depthWrite: false,
    uniforms: {
      ...shared,
      uTex: { value: null },
      uColor: { value: new THREE.Color('#0B0B0C') },
      uOpacity: { value: 1 },
      uMaskMode: { value: 1 },
      uClip: { value: 1 },
    },
  });
  const nameMesh = new THREE.Mesh(quadGeo, nameMat);
  nameMesh.renderOrder = 5;
  scene.add(nameMesh);
  let nameAspect = 4;
  let nameLines = ['Dennis Johnson'];

  /* ---- layout state ---- */
  const L = { halfH: 3, halfW: 5, R: 2.35, pitch: 0.7, dTheta: (Math.PI * 2) / 4.7, wide: [1.9, 1.425], square: [1.5, 1.5], camZ: 12, worldPerPx: 0.01 };

  function resize(w, h, dpr, dprBg = dpr) {
    setResolution(w, h, dpr, dprBg);
    camera.aspect = w / h;
    const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const portrait = w / h < 0.9;
    if (portrait) {
      L.R = 1.5;
      L.wide = [1.5, 1.125];
      L.square = [1.2, 1.2];
      L.pitch = 0.56;
      const halfW = L.R + 0.62;
      L.camZ = Math.max(halfW / (t * camera.aspect), 3.4 / t);
    } else {
      L.R = 2.35;
      L.wide = [1.9, 1.425];
      L.square = [1.5, 1.5];
      L.pitch = 0.7;
      const halfW = L.R + 1.0 + (w > 900 ? 1.5 : 0);
      L.camZ = Math.max(3.25 / t, halfW / (t * camera.aspect));
    }
    camera.position.set(0, 0, L.camZ);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    L.halfH = L.camZ * t;
    L.halfW = L.halfH * camera.aspect;
    L.worldPerPx = (L.halfH * 2) / h;
    L.portrait = portrait;
    L.w = w; L.h = h;
    for (const m of spiral) {
      m.material.uniforms.uBend.value = 0.55 / (2 * L.R);
      m.material.uniforms.uFog.value.set(L.camZ - L.R * 0.2, L.camZ + L.R * 1.1);
    }
    for (const m of [...craft, ...craftRef]) m.material.uniforms.uFog.value.set(L.camZ + 0.5, L.camZ + 5);
    buildName(nameLines);
  }

  // Draws the name into a texture exactly `widthPx` wide; returns its height in px,
  // so the page can reserve that much room for it.
  let nameWidthPx = 0;
  function buildName(lines, widthPx) {
    nameLines = lines;
    if (widthPx) nameWidthPx = widthPx;
    if (!L.w) return 0;
    const dpr = Math.min(2.5, shared.uDpr.value);
    const pxW = nameWidthPx || L.w - (L.portrait ? 28 : 48);
    const c = document.createElement('canvas');
    const ctx = c.getContext('2d');
    const probe = 200;
    ctx.font = `560 ${probe}px "Mona Sans"`;
    const track = -0.045;
    const widths = lines.map((s) => ctx.measureText(s).width + s.length * probe * track);
    const size = probe * pxW / Math.max(...widths);
    const lh = size * 0.86;
    const W = Math.ceil(pxW * dpr), H = Math.ceil((lh * (lines.length - 1) + size * 0.98) * dpr);
    c.width = W; c.height = H;
    ctx.scale(dpr, dpr);
    ctx.font = `560 ${size}px "Mona Sans"`;
    if ('letterSpacing' in ctx) ctx.letterSpacing = `${size * track}px`;
    ctx.fillStyle = '#fff';
    ctx.textBaseline = 'alphabetic';
    lines.forEach((s, i) => {
      const lw = ctx.measureText(s).width;
      const x = lines.length > 1 ? 0 : (pxW - lw) / 2;
      ctx.fillText(s, x, size * 0.76 + i * lh);
    });
    const tex = new THREE.CanvasTexture(c);
    tex.minFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    tex.colorSpace = THREE.NoColorSpace;
    if (nameMat.uniforms.uTex.value) nameMat.uniforms.uTex.value.dispose();
    nameMat.uniforms.uTex.value = tex;
    nameAspect = W / H;
    const ww = pxW * L.worldPerPx;
    nameMesh.scale.set(ww, ww / nameAspect, 1);
    return pxW / nameAspect;
  }

  function setCovers(canvases, projectShapes) {
    textures = canvases.map((cv) => {
      const t = new THREE.CanvasTexture(cv);
      t.colorSpace = THREE.NoColorSpace;
      t.anisotropy = Math.min(8, maxAniso);
      t.minFilter = THREE.LinearMipmapLinearFilter;
      t.generateMipmaps = true;
      return t;
    });
    shapes = projectShapes;
  }

  const tmpV = new THREE.Vector3();
  const mod = (a, n) => ((a % n) + n) % n;

  function sizeOf(k) { return shapes[k] === 'square' ? L.square : L.wide; }

  /* ---- per frame ---- */
  function update(st) {
    const n = textures.length;
    shared.uTime.value = st.time;
    shared.uInkA.value.set(st.inkA.top, st.inkA.bottom, st.inkA.amp, st.inkA.on ? 1 : 0);
    shared.uInkB.value.set(st.inkB.top, 0, st.inkB.amp, st.inkB.on ? 1 : 0);
    bgMat.uniforms.uNeg.value = st.negative ? 1 : 0;
    shared.uClipTop.value = st.clipTop ?? -1e5;

    // liquid
    const lq = st.liquid;
    for (let i = 0; i < N_LIQ; i++) liquidPts[i].set(lq.flat[i * 2], lq.flat[i * 2 + 1]);
    bgMat.uniforms.uRad.value = lq.radii;
    bgMat.uniforms.uBox.value.set(lq.box[0], lq.box[1], lq.box[2], lq.box[3]);
    bgMat.uniforms.uLiquid.value = st.liquidAlpha;

    // spiral
    const showSpiral = st.spiralOn && n > 0;
    const cx = st.spiralX;
    const cy = st.spiralY || 0;
    const S = st.scale || 1;
    const R = L.R * st.radius * S;
    const pitch = L.pitch * S;
    const lean = st.lean || 0;
    const base = Math.floor(st.p) - Math.floor(POOL / 2);
    const fogColor = st.negative ? [0.04, 0.04, 0.045] : [0.9, 0.905, 0.915];
    for (let s = 0; s < POOL; s++) {
      const m = spiral[s], sh = shadows[s];
      const j = base + s;
      const rel = j - st.p;
      const ang = rel * L.dTheta + st.spin;
      const y = cy - rel * pitch;
      const visible = showSpiral && Math.abs(y) < L.halfH + 1.4;
      m.visible = visible;
      sh.visible = visible && !st.negative;
      if (!visible) { m.userData.project = -1; continue; }
      const k = mod(j, n);
      const [w0, h0] = sizeOf(k);
      const w = w0 * S, h = h0 * S;
      const x = cx + Math.sin(ang) * R;
      const z = Math.cos(ang) * R;
      m.position.set(x, y, z);
      m.rotation.set(lean * (0.6 + 0.4 * Math.cos(ang)), ang, 0);
      m.scale.set(w, h, 1);
      const u = m.material.uniforms;
      u.uTex.value = textures[k];
      u.uSize.value.set(w, h);
      u.uMaskMode.value = st.negative ? 0 : 1;
      u.uFogColor.value.setRGB(...fogColor);
      if (st.negative) u.uBack.value.setRGB(0.2, 0.205, 0.215); else u.uBack.value.setRGB(0.915, 0.918, 0.922);
      u.uHover.value += ((st.hover === k && rel > -0.6 && rel < 0.6 ? 1 : 0) - u.uHover.value) * 0.15;
      m.userData.project = k;
      m.userData.rel = rel;

      // shadow on the wall behind
      const wallZ = -R - 1.3;
      const dz = z - wallZ;
      sh.position.set(x + dz * 0.27, y - dz * 0.33, wallZ);
      const soft = 0.06 + dz * 0.07;
      const sw = w * Math.max(0.14, Math.abs(Math.cos(ang))) + soft * 2;
      sh.scale.set(sw, h + soft * 2, 1);
      sh.material.uniforms.uSize.value.set(sw, h + soft * 2);
      sh.material.uniforms.uSoft.value = soft;
      sh.material.uniforms.uOpacity.value = 0.26 * (1 - Math.min(0.7, dz / (2 * R + 3))) * st.shadowAlpha;
    }

    // name
    nameMesh.visible = st.nameAlpha > 0.001;
    if (nameMesh.visible) {
      const nh = nameMesh.scale.y;
      if (st.nameRect) {
        // sit exactly on the slot the page reserved for it
        const r = st.nameRect;
        const wpp = L.worldPerPx;
        nameMesh.scale.set(r.w * wpp, r.w * wpp / nameAspect, 1);
        nameMesh.position.set((r.x + r.w / 2 - L.w / 2) * wpp, (L.h / 2 - (r.y + r.h / 2)) * wpp - st.nameDrop * nh * 1.1, 0);
      } else {
        const bottomPx = L.portrait ? 18 : 14;
        nameMesh.position.set(0, -L.halfH + bottomPx * L.worldPerPx + nh / 2 - st.nameDrop * nh * 1.1, 0);
      }
      nameMat.uniforms.uOpacity.value = st.nameAlpha;
      nameMat.uniforms.uColor.value.set(st.negative ? '#EDEEF0' : '#0B0B0C');
      nameMat.uniforms.uMaskMode.value = st.negative ? 0 : 1;
      nameMat.uniforms.uClip.value = st.nameReveal ?? 1;
    }

    // craft room
    const showCraft = st.craftOn && n > 0;
    const floorY = L.portrait ? -1.9 : -1.45;
    const spacing = L.portrait ? 1.6 : 2.2;
    const cbase = Math.floor(st.craftQ) - Math.floor(CRAFT / 2);
    for (let s = 0; s < CRAFT; s++) {
      const m = craft[s], r = craftRef[s];
      m.visible = r.visible = showCraft;
      if (!showCraft) continue;
      const j = cbase + s;
      const rel = j - st.craftQ;
      const k = mod(j + 3, n);
      const [w0, h0] = sizeOf(k);
      const w = w0 * 0.86, h = h0 * 0.86;
      const x = rel * spacing;
      const z = -1.2 - Math.abs(rel) * 0.35;
      const ry = -Math.max(-1.25, Math.min(1.25, rel * 0.62));
      m.position.set(x, floorY + h / 2 + 0.02, z);
      m.rotation.set(0, ry, 0);
      m.scale.set(w, h, 1);
      r.position.set(x, floorY - h / 2 - 0.02, z);
      r.rotation.set(0, ry, 0);
      r.scale.set(w, -h, 1);
      for (const mm of [m, r]) {
        const u = mm.material.uniforms;
        u.uTex.value = textures[k];
        u.uSize.value.set(w, h);
        u.uFloorY.value = floorY;
      }
    }
    if (showCraft) {
      tmpV.set(0, floorY, -1.2).project(camera);
      bgMat.uniforms.uFloor.value = (1 - (tmpV.y * 0.5 + 0.5)) * L.h;
    } else {
      bgMat.uniforms.uFloor.value = -1;
    }
  }

  /* ───────── the journey: portrait, fly-through prints, kinetic type, drifting covers ───────── */
  const texLoader = new THREE.TextureLoader();
  const PAPER_FOG = new THREE.Color('#E8E9EC');

  const portrait = new THREE.Mesh(planeGeo, cardMaterial(1));
  portrait.rotation.order = 'YXZ';
  portrait.renderOrder = 2;
  portrait.material.uniforms.uBend.value = 0.035;
  portrait.material.uniforms.uFogAmt.value = 0;
  portrait.visible = false;
  scene.add(portrait);
  let portraitAspect = 0.8;
  function setPortrait(src) {
    texLoader.load(src, (t) => {
      t.colorSpace = THREE.NoColorSpace;
      t.anisotropy = Math.min(8, maxAniso);
      portraitAspect = t.image.width / t.image.height;
      portrait.material.uniforms.uTex.value = t;
    });
  }

  function textMesh(lines, weight = 700) {
    const c = document.createElement('canvas');
    const ctx = c.getContext('2d');
    const size = 300;
    const track = -0.05;
    ctx.font = `${weight} ${size}px "Mona Sans"`;
    const widths = lines.map((s) => ctx.measureText(s).width + s.length * size * track);
    const lh = size * 0.88;
    c.width = Math.ceil(Math.max(...widths) + size * 0.2);
    c.height = Math.ceil(lh * (lines.length - 1) + size * 1.02);
    ctx.font = `${weight} ${size}px "Mona Sans"`;
    if ('letterSpacing' in ctx) ctx.letterSpacing = `${size * track}px`;
    ctx.fillStyle = '#fff';
    lines.forEach((s, i) => {
      const w = ctx.measureText(s).width;
      ctx.fillText(s, (c.width - w) / 2, size * 0.8 + i * lh);
    });
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.NoColorSpace;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.anisotropy = Math.min(8, maxAniso);
    const mat = new THREE.ShaderMaterial({
      vertexShader: QUAD_VERT,
      fragmentShader: NAME_FRAG,
      transparent: true,
      depthTest: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        ...shared,
        uTex: { value: tex },
        uColor: { value: new THREE.Color('#0B0B0C') },
        uOpacity: { value: 1 },
        uMaskMode: { value: 0 },
        uClip: { value: 1 },
      },
    });
    const m = new THREE.Mesh(quadGeo, mat);
    m.renderOrder = 4;
    m.visible = false;
    m.userData.aspect = c.width / c.height;
    scene.add(m);
    return m;
  }

  let selectedType = null;
  const plates = [];
  const plateTitles = [];
  function setFeatured(list, label) {
    selectedType = textMesh(label, 760);
    list.forEach(({ k, canvas, name }) => {
      const t = new THREE.CanvasTexture(canvas);
      t.colorSpace = THREE.NoColorSpace;
      t.anisotropy = Math.min(8, maxAniso);
      t.minFilter = THREE.LinearMipmapLinearFilter;
      const m = new THREE.Mesh(planeGeo, cardMaterial(0));
      m.rotation.order = 'YXZ';
      m.renderOrder = 2;
      const u = m.material.uniforms;
      u.uTex.value = t;
      u.uBend.value = 0.05;
      u.uFog.value.set(9, 46);
      u.uFogAmt.value = 0.92;
      u.uFogColor.value.copy(PAPER_FOG);
      m.userData.project = k;
      m.visible = false;
      scene.add(m);
      plates.push(m);
      plateTitles.push(textMesh([name], 760));
    });
  }

  // a sharper print for a featured plate, loaded after the page has opened
  function upgradePlate(k, image) {
    const m = plates.find((pm) => pm.userData.project === k);
    if (!m) return;
    const t = new THREE.CanvasTexture(image);
    t.colorSpace = THREE.NoColorSpace;
    t.anisotropy = Math.min(8, maxAniso);
    t.minFilter = THREE.LinearMipmapLinearFilter;
    renderer.initTexture(t); // upload now, not mid-scroll when the plate comes into view
    const old = m.material.uniforms.uTex.value;
    m.material.uniforms.uTex.value = t;
    old?.dispose();
  }

  const DEBRIS = mobile ? 12 : 18;
  const debris = [];
  for (let i = 0; i < DEBRIS; i++) {
    const m = new THREE.Mesh(planeGeo, cardMaterial(0));
    m.rotation.order = 'YXZ';
    m.renderOrder = 1;
    const u = m.material.uniforms;
    u.uBend.value = 0.08;
    u.uFog.value.set(6, 40);
    u.uFogAmt.value = 0.94;
    u.uFogColor.value.copy(PAPER_FOG);
    m.visible = false;
    scene.add(m);
    debris.push(m);
  }

  const J = { zFirst: -14, gap: 13 };
  const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  const tanBase = Math.tan(THREE.MathUtils.degToRad(15));
  const lookTarget = new THREE.Vector3();
  const plateInfo = { index: -1, u: 0 };

  /* s: journey position in units: 0–1 dolly zoom, 1–2 fly through the spiral, 2… one unit per print */
  function updateJourney(js) {
    const on = js && js.on;
    portrait.visible = !!on;
    if (selectedType) selectedType.visible = false;
    plates.forEach((m, i) => { m.visible = false; plateTitles[i].visible = false; });
    debris.forEach((m) => { m.visible = false; });
    if (!on) {
      camera.fov = 30;
      camera.position.set(0, 0, L.camZ);
      camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();
      plateInfo.index = -1;
      return plateInfo;
    }

    const s = js.s;
    const nF = plates.length;
    const z0 = L.camZ;
    const aspect = L.w / L.h;
    const wideLayout = aspect > 1.15;

    // camera: dolly zoom, then a rush forward, then a slow glide past each print
    let cz, fov;
    const fovA = 2 * THREE.MathUtils.radToDeg(Math.atan(tanBase / 0.5));
    if (s <= 1) {
      const e = easeIO(clamp01(s));
      cz = z0 + (z0 * 0.5 - z0) * e;
      fov = 2 * THREE.MathUtils.radToDeg(Math.atan(tanBase * z0 / cz));
    } else if (s <= 2) {
      const e = easeIO(clamp01(s - 1));
      cz = z0 * 0.5 + (J.zFirst + 12 - z0 * 0.5) * e;
      fov = fovA + (42 - fovA) * e;
    } else {
      const x = Math.min(s - 2, nF - 0.0001);
      const i = Math.floor(x), u = x - i;
      cz = J.zFirst - i * J.gap + 12 - J.gap * (u + 0.12 * Math.sin(2 * Math.PI * u));
      fov = 42;
      plateInfo.index = i;
      plateInfo.u = u;
    }
    if (s < 2) { plateInfo.index = -1; plateInfo.u = 0; }
    const sway = js.motion ? 1 : 0;
    const cx = js.px * 0.32 * sway, cy = js.py * 0.22 * sway;
    camera.position.set(cx, cy, cz);
    camera.fov = fov;
    camera.updateProjectionMatrix();
    let lookX = cx * 0.55;
    if (plateInfo.index >= 0 && wideLayout) {
      const side = plateInfo.index % 2 === 0 ? 1 : -1;
      lookX += side * 0.35 * Math.sin(Math.PI * plateInfo.u);
    }
    lookTarget.set(lookX, cy * 0.55, cz - 10);
    camera.lookAt(lookTarget);

    nameMat.uniforms.uOpacity.value *= clamp01((cz - 0.8) / 3);

    // the portrait sits in the spiral's heart, then falls away as we fly through
    const c = js.center;
    const pw = 2.05 * c.S, ph = pw / portraitAspect;
    const fall = easeIO(clamp01(s - 1));
    portrait.position.set(c.x, c.y - fall * 4.2 * c.S, -fall * 1.5);
    portrait.rotation.set(fall * 1.15, js.motion ? js.px * 0.12 : 0, 0);
    portrait.scale.set(pw, ph, 1);
    portrait.material.uniforms.uSize.value.set(pw, ph);
    portrait.material.uniforms.uMaskMode.value = 1;

    // giant type we fly through
    const tanF = Math.tan(THREE.MathUtils.degToRad(fov / 2));
    // fixed world size, so it really grows as we approach and passes beyond the viewer
    if (selectedType && s > 0.45 && cz > -5.2) {
      const z = -5;
      const w = 2 * (z0 - z) * tanBase * aspect * (wideLayout ? 0.62 : 0.95);
      selectedType.visible = true;
      selectedType.position.set(0, 0, z);
      selectedType.scale.set(w, w / selectedType.userData.aspect, 1);
      selectedType.material.uniforms.uOpacity.value = clamp01((s - 0.45) / 0.45) * clamp01((cz - z - 0.6) / 2.4);
    }

    // the featured prints
    const visW = (d) => 2 * d * Math.tan(THREE.MathUtils.degToRad(21)) * aspect;
    plates.forEach((m, i) => {
      const z = J.zFirst - i * J.gap;
      if (z > cz + 0.5 || cz - z > 60) return;
      const side = i % 2 === 0 ? 1 : -1;
      let w, x, y;
      if (wideLayout) { w = Math.min(3.5, visW(5.5) * 0.48); x = side * Math.min(1.7, visW(5.5) * 0.26); y = 0; }
      else { w = visW(5.5) * 0.88; x = 0; y = 0.62 * (aspect < 0.7 ? 1.4 : 1); }
      const h = w * 0.75;
      const local = clamp01((J.zFirst - i * J.gap + 12 - cz) / J.gap);
      m.visible = true;
      m.position.set(x, y, z);
      m.rotation.set((local - 0.5) * -0.12, (wideLayout ? -side * 0.3 : 0) + (local - 0.5) * 0.3, 0);
      m.scale.set(w, h, 1);
      m.material.uniforms.uSize.value.set(w, h);
      m.material.uniforms.uHover.value += ((js.hover === m.userData.project ? 1 : 0) - m.material.uniforms.uHover.value) * 0.15;

      // each project's name, huge, behind its print; it arrives with the print and we fly through it
      const t = plateTitles[i];
      const tz = z - 3.4;
      const tw = wideLayout ? w * 2.1 : visW(8.9) * 1.15;
      const appear = clamp01((s - (2 + i - 0.45)) / 0.4);
      t.visible = appear > 0 && tz < cz - 0.15;
      // anchored to its print's side, so it stays clear of the caption
      t.position.set(wideLayout ? x * 1.55 : 0, wideLayout ? 0 : -0.35, tz);
      t.scale.set(tw, tw / t.userData.aspect, 1);
      t.material.uniforms.uOpacity.value = 0.94 * appear * clamp01((cz - tz - 0.6) / 2.4);
    });

    // covers drifting around the flight path, for depth
    if (s > 0.55 && textures.length) {
      const spanZ = J.gap * nF + 10;
      debris.forEach((m, i) => {
        const a = i * 2.39996;
        const r = (4.4 + ((i * 37) % 10) / 10 * 3.0) * (wideLayout ? 1 : 0.62);
        const z = -4 - (i + 0.5) * (spanZ / DEBRIS);
        const depth = cz - z;
        if (depth < 0.4 || depth > 46) return;
        const k = i % textures.length;
        const [w0, h0] = sizeOf(k);
        const sc = 0.55 + ((i * 53) % 10) / 10 * 0.35;
        m.position.set(Math.cos(a) * r * aspect * 0.62, Math.sin(a) * r * 0.75, z);
        let g = clamp01((46 - depth) / 9); // grow in out of the fog
        // ease away from the caption while a print is being read
        if (plateInfo.index >= 0) {
          const weight = Math.sin(Math.PI * plateInfo.u);
          tmpV.copy(m.position).project(camera);
          let into;
          if (wideLayout) {
            const captionSide = plateInfo.index % 2 === 0 ? -1 : 1;
            into = Math.max(0, tmpV.x * captionSide) * (1 - Math.max(0, (Math.abs(tmpV.y) - 0.75) / 0.2));
          } else {
            into = -tmpV.y + 0.05;
          }
          const t = clamp01(into / 0.3);
          g *= 1 - weight * t * t * (3 - 2 * t);
        }
        if (g < 0.02) return;
        const w = w0 * sc * g, h = h0 * sc * g;
        m.visible = true;
        m.rotation.set(Math.sin(a) * 0.35 + (cz - z) * 0.01, -Math.cos(a) * 0.55 + s * 0.06 * (i % 2 ? 1 : -1), 0);
        m.scale.set(w, h, 1);
        m.material.uniforms.uTex.value = textures[k];
        m.material.uniforms.uSize.value.set(w, h);
      });
    }
    return plateInfo;
  }

  function render() {
    if (split) {
      renderer.setRenderTarget(bgTarget);
      renderer.render(bgScene, camera);
      renderer.setRenderTarget(null);
    }
    renderer.render(scene, camera);
  }
  function setPixelRatio(dpr, dprBg = dpr) { setResolution(L.w, L.h, dpr, dprBg); }

  // which card is under the pointer (front-facing, nearest)
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  function pick(x, y) {
    ndc.set((x / L.w) * 2 - 1, -(y / L.h) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects([...spiral, ...plates].filter((m) => m.visible), false);
    for (const h of hits) {
      const m = h.object;
      const toCam = tmpV.copy(camera.position).sub(h.point);
      const normal = new THREE.Vector3(0, 0, 1).applyQuaternion(m.quaternion);
      if (normal.dot(toCam) > 0) return m.userData.project;
    }
    return -1;
  }

  // screen x of the spiral's front card (for layout hints)
  function frontScreen() {
    const m = spiral.find((mm) => mm.visible && Math.abs(mm.userData.rel) < 0.5);
    if (!m) return null;
    tmpV.copy(m.position).project(camera);
    return { x: (tmpV.x * 0.5 + 0.5) * L.w, y: (1 - (tmpV.y * 0.5 + 0.5)) * L.h };
  }

  return { renderer, resize, update, render, setPixelRatio, setCovers, buildName, pick, frontScreen, setPortrait, setFeatured, upgradePlate, updateJourney, layout: L };
}
