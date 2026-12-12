/*
 * The liquid that follows the cursor: a chain of points.
 * The head chases the pointer; each point chases the one before it,
 * a little slower, so a fast flick stretches the chain into a thin
 * streak. When the pointer rests, the target wanders on its own.
 */

export const LIQUID_POINTS = 10;

export class Liquid {
  constructor() {
    this.pts = [];
    const x = innerWidth * 0.62, y = innerHeight * 0.42;
    for (let i = 0; i < LIQUID_POINTS; i++) this.pts.push({ x, y });
    this.target = { x, y };
    this.lastMove = -10;
    this.lastInput = 0;
    this.hasPointer = false;
    this.pressed = false;
    this.radii = new Float32Array(LIQUID_POINTS);
    this.flat = new Float32Array(LIQUID_POINTS * 2);
    this.box = [0, 0, 0, 0];
    this.speed = 0;
    this.resize();
  }

  resize() {
    this.scale = Math.min(1.15, Math.max(0.62, Math.min(innerWidth, innerHeight) / 860));
    this.home = { x: innerWidth * (innerWidth > 760 ? 0.62 : 0.7), y: innerHeight * (innerWidth > 760 ? 0.4 : 0.7) };
  }

  pointer(x, y, t) {
    this.target.x = x;
    this.target.y = y;
    this.lastMove = t;
    this.lastInput = t;
    this.hasPointer = true;
  }

  poke(t) { this.lastInput = t; }

  release() {
    this.hasPointer = false;
  }

  update(dt, t, reduced) {
    dt = Math.min(dt, 1 / 20);
    // it wanders when left alone, then settles: nothing moves on its own for more than ~5 s
    const settle = Math.min(1, Math.max(0, (this.lastInput + 6 - t) / 1.5));
    const idle = (this.hasPointer ? Math.min(1, Math.max(0, (t - this.lastMove - 1.1) / 1.8)) : 1) * settle;
    const base = this.hasPointer ? this.target : this.home;
    const amp = (this.hasPointer ? 46 : Math.min(innerWidth, innerHeight) * 0.16) * this.scale * (reduced ? 0 : 1);
    const wx = (Math.sin(t * 0.37) * 0.7 + Math.sin(t * 0.83 + 1.3) * 0.3) * amp * idle;
    const wy = (Math.cos(t * 0.29) * 0.6 + Math.sin(t * 0.61 + 0.4) * 0.4) * amp * 0.8 * idle;
    const tx = base.x + wx, ty = base.y + wy;

    const head = this.pts[0];
    const a0 = 1 - Math.exp(-dt * 15);
    const px = head.x, py = head.y;
    head.x += (tx - head.x) * a0;
    head.y += (ty - head.y) * a0;
    const v = Math.hypot(head.x - px, head.y - py) / Math.max(dt, 1e-3);
    this.speed += (v - this.speed) * 0.2;

    for (let i = 1; i < LIQUID_POINTS; i++) {
      const p = this.pts[i], q = this.pts[i - 1];
      const a = 1 - Math.exp(-dt * (30 - i * 2.2));
      p.x += (q.x - p.x) * a;
      p.y += (q.y - p.y) * a;
    }

    const R = 42 * this.scale;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let i = 0; i < LIQUID_POINTS; i++) {
      const k = i / (LIQUID_POINTS - 1);
      this.radii[i] = Math.max(1.6, R * Math.pow(1 - k, 1.35));
      const p = this.pts[i];
      this.flat[i * 2] = p.x;
      this.flat[i * 2 + 1] = p.y;
      x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y);
      x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y);
    }
    const pad = R + 70;
    this.box[0] = x0 - pad; this.box[1] = y0 - pad;
    this.box[2] = x1 + pad; this.box[3] = y1 + pad;
  }
}
