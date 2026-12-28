import { WORLD_W, WORLD_H, project, clamp } from './geo.js';
import { surPC } from './pc.js';

/** Caméra : centre en unités de carte, échelle en pixels par unité (≈ par degré). */
export class Camera {
  constructor() {
    this.w = 800;
    this.h = 600;
    [this.cx, this.cy] = project(26, 72);
    this.scale = 7;
    this.initialised = false;
  }

  get minScale() {
    return Math.min(this.w / WORLD_W, this.h / WORLD_H);
  }

  get maxScale() { return surPC() ? 700 : 280; }   // grand écran : on peut s'approcher davantage

  resize(w, h) {
    this.w = w;
    this.h = h;
    if (!this.initialised) {
      this.scale = clamp(Math.max(w / 55, h / WORLD_H), this.minScale, this.maxScale);
      this.initialised = true;
    }
    this.clampPosition();
  }

  toScreen(x, y) {
    return [(x - this.cx) * this.scale + this.w / 2, (y - this.cy) * this.scale + this.h / 2];
  }

  toWorld(sx, sy) {
    return [(sx - this.w / 2) / this.scale + this.cx, (sy - this.h / 2) / this.scale + this.cy];
  }

  zoomAt(sx, sy, factor) {
    const [wx, wy] = this.toWorld(sx, sy);
    this.scale = clamp(this.scale * factor, this.minScale, this.maxScale);
    // le point sous le doigt reste en place
    this.cx = wx - (sx - this.w / 2) / this.scale;
    this.cy = wy - (sy - this.h / 2) / this.scale;
    this.clampPosition();
  }

  panBy(dx, dy) {
    this.cx -= dx / this.scale;
    this.cy -= dy / this.scale;
    this.clampPosition();
  }

  /** Cadre une boîte (unités de carte) dans la zone libre de l'écran. */
  fitBox(x0, y0, x1, y1) {
    const bw = Math.max(x1 - x0, 2), bh = Math.max(y1 - y0, 2);
    this.scale = clamp(Math.min((this.w - 30) / bw, (this.h - 330) / bh), this.minScale, 40);
    this.cx = (x0 + x1) / 2; this.cy = (y0 + y1) / 2 + 60 / this.scale;
    this.clampPosition();
  }

  /** À l'ouverture, la carte remplit tout l'écran ; si le royaume n'y tient plus, on se cale sur sa capitale. On peut ensuite dézoomer. */
  cover(x, y) {
    const s = Math.max(this.w / WORLD_W, this.h / WORLD_H); if (this.scale < s) { this.scale = s; this.cx = x; this.cy = y; }
    const hw = this.w / (2 * this.scale), hh = this.h / (2 * this.scale); this.cx = clamp(this.cx, hw, WORLD_W - hw); this.cy = clamp(this.cy, hh, WORLD_H - hh);
  }

  focus(x, y, minScale = 0) {
    this.cx = x;
    this.cy = y;
    if (this.scale < minScale) this.scale = minScale;
    this.clampPosition();
  }

  /** La carte reste à l'écran (avec une marge pour passer sous le panneau) ; si elle est plus petite, elle est centrée. */
  clampPosition() {
    const halfW = this.w / (2 * this.scale);
    const halfH = this.h / (2 * this.scale);
    const padX = 40 / this.scale;
    const padY = 260 / this.scale;
    this.cx = WORLD_W <= 2 * halfW ? WORLD_W / 2 : clamp(this.cx, halfW - padX, WORLD_W - halfW + padX);
    this.cy = WORLD_H <= 2 * halfH ? WORLD_H / 2 : clamp(this.cy, halfH - padY, WORLD_H - halfH + padY);
  }

  /** Fait défiler la carte pour que (x,y) reste dans la zone libre entre le bandeau du haut et le panneau du bas. */
  ensureVisible(x, y, top, bottom) {
    const [, sy] = this.toScreen(x, y);
    const lo = top + 30;
    const hi = bottom - 40;
    if (sy < lo || sy > hi) {
      const target = (top + bottom) / 2;
      this.cy += (sy - target) / this.scale;
      this.clampPosition();
    }
  }
}
