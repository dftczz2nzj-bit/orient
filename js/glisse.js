// Déplacement fluide de la carte. Pendant le geste, on ne redessine rien : on fait glisser une grande image déjà prête
// (deux écrans de large et de haut), préparée par petits morceaux dès que la carte est au repos.
import { WORLD_W, WORLD_H } from './geo.js';
import { carreauxPrets } from './carreaux.js';

const camera = (cx, cy, s, w, h) => ({ cx, cy, w, h, scale: s, toScreen: (x, y) => [(x - cx) * s + w / 2, (y - cy) * s + h / 2], toWorld: (x, y) => [(x - w / 2) / s + cx, (y - h / 2) / s + cy] });
const toile = (c, W, H) => { if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } const x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.clearRect(0, 0, W, H); return x; };
const neuve = () => document.createElement('canvas');

export const GLISSE = {
  /** Ce dont dépend l'image entière ; un simple changement de détail (sélection…) passe par `rev`. */
  cleVue() { const o = this.overlayObj || {}; return [this.cleFond(), this.game.t, this.game.player, o.layer, o.fogOn, o.diplo, this.sansPays].join('|'); },
  /** Un doigt, la molette ou l'élan viennent de bouger la carte. */
  bouger() {
    this.geste = true; clearTimeout(this._tFin); clearTimeout(this._tGrand);
    this._tFin = setTimeout(() => { this.geste = false; this.finGeste = true; this.redessine(); }, 170);
    if (!this._rafG) this._rafG = requestAnimationFrame(() => { this._rafG = 0; if (this.geste) this.glisser(); });
  },
  /** Toucher juste après un déplacement : la carte doit être à jour. */
  poser() { if (!this.geste && !this.flou) return; clearTimeout(this._tFin); this.geste = false; this.finGeste = !this.flou; this.flou = false; this.draw(); },
  couvre(p) { const { cam } = this, r = cam.scale / p.s; return Math.abs(cam.cx - p.cx) * cam.scale <= (p.w * r - cam.w) / 2 + 0.6 && Math.abs(cam.cy - p.cy) * cam.scale <= (p.h * r - cam.h) / 2 + 0.6; },
  /** Une image du décor arrive après coup : le fond est refait par petits morceaux, l'écran garde l'ancien en attendant. */
  fondTardif() { if (!this.monde || !this.net) return this.requestDraw(); if (this.grand) this.grand.sale = true; this.vieux = true; if (!this.geste) this.apprete(); },
  /** Garde une copie de l'image qui vient d'être dessinée ; `sol` : avant les noms et les armées. */
  garder(quoi = 'img') {
    const c = this.canvas, N = this.net ||= { img: neuve(), sol: neuve() }, x = toile(N[quoi], c.width, c.height), { cam } = this; x.drawImage(c, 0, 0);
    if (quoi === 'img') Object.assign(N, { cx: cam.cx, cy: cam.cy, s: cam.scale, w: cam.w, h: cam.h, k: this.cleVue() });
  },
  /** L'image d'un moment du geste. Sans changement de zoom, la grande image suffit. Sinon le sol et les villes sont étirés avec la carte ; noms et armées sont redessinés par-dessus. */
  glisser() {
    const { ctx, cam, dpr } = this, k = this.cleVue(), strat = this.overlayObj?.layer === 'strategique', G = this.grand?.k === k ? this.grand : null, N = this.net?.k === k ? this.net : null, M = this.monde?.o === this.overlayObj?.layer ? this.monde : null;
    if (!G && !N) return this.draw();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = '#2a2118'; ctx.fillRect(0, 0, cam.w, cam.h);
    const frais = G && G.rev === this.rev, seul = frais && this.couvre(G), q = strat || (seul && G.s === cam.scale) ? 'img' : 'sol';
    if (!seul && M) this.poserPhoto(M.img, M, cam.scale);
    if (G) this.poserPhoto(G[q], G, cam.scale);
    if (N && !frais) this.poserPhoto(N[q], N, cam.scale);
    if (q === 'sol') { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalAlpha = 1; this.dessusNoms(); this.dessusForces(); }
    if (this.style.vignette && !strat) { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); this.drawVignette(); }
  },
  /** À l'arrêt après un simple déplacement, la grande image suffit : rien à redessiner. */
  arret() {
    const G = this.grand, fin = this.finGeste; this.finGeste = false; if (!fin || this.overlayObj?.layer === 'strategique') { this.flou = false; return false; }
    if (!G || G.rev !== this.rev || G.s !== this.cam.scale || G.k !== this.cleVue() || !this.couvre(G)) {
      // plus loin que la grande image : si le fond manque, on garde l'image glissée et on en prépare une nouvelle par morceaux
      const p = this.photos?.[0]; if (!this.fondFige() || !this.monde || this.net?.k !== this.cleVue() || (p && p.s === this.cam.scale && !p.sale && p.cle === this.cleFond() && this.couvre(p))) { this.flou = false; return false; }
      this.flou = true; this.glisser(); clearTimeout(this._tGrand); this.faireGrand(); return true;
    }
    this.flou = false;
    this.glisser(); const { cam } = this, dx = (G.cx - cam.cx) * cam.scale + (cam.w - G.w) / 2, dy = (G.cy - cam.cy) * cam.scale + (cam.h - G.h) / 2;
    this.overlayObj.hits = G.hits.map((h) => ({ ...h, x: h.x + dx, y: h.y + dy })); this.apprete(); return true;
  },
  /** Dessine ailleurs que sur l'écran, puis remet tout en place. */
  ailleurs(ctx, cam, dpr, fn) {
    const o = this.overlayObj, A = this.annexe ||= neuve(), g = [this.ctx, this.cam, this.dpr, this.terrTmp, o.cam, o.hits];
    [this.ctx, this.cam, this.dpr, this.terrTmp, o.cam] = [ctx, cam, dpr, A, cam]; this.enFab = true; this.calerAlpha(ctx); ctx.save(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    try { return fn(o); } finally { ctx.restore(); [this.ctx, this.cam, this.dpr, this.terrTmp, o.cam, o.hits] = g; this.enFab = false; }
  },
  /** Le fond d'un mois en 2 × 4 petits dessins, pour ne jamais bloquer le doigt. */
  etapesFond(p) {
    const E = [], { dpr } = this, W = Math.round(p.w * dpr), H = Math.round(p.h * dpr), T = this.morceau ||= neuve(), w = Math.ceil(p.w / 2), h = Math.ceil(p.h / 2);
    for (const k of ['bas', 'haut']) for (let i = 0; i < 4; i++) E.push(() => {
      if (!i) toile(p[k], W, H); const x0 = (i % 2) * w, y0 = (i >> 1) * h, cam = camera(p.cx + (x0 + w / 2 - p.w / 2) / p.s, p.cy + (y0 + h / 2 - p.h / 2) / p.s, p.s, w, h), t = toile(T, Math.round(w * dpr), Math.round(h * dpr));
      const mf = this._mf; this._mf = p;
      try { this.ailleurs(t, cam, dpr, () => { t.setTransform(dpr * p.s, 0, 0, dpr * p.s, dpr * (w / 2 - cam.cx * p.s), dpr * (h / 2 - cam.cy * p.s)); t.beginPath(); t.rect(0, 0, WORLD_W, WORLD_H); t.clip(); if (k === 'bas') this.fondBas(); else this.fondHaut(); }); } finally { this._mf = mf; }
      p[k].getContext('2d').drawImage(T, Math.round(x0 * dpr), Math.round(y0 * dpr));
    });
    return E;
  },
  /** Enchaîne des étapes en rendant la main entre chacune ; tout s'arrête si la carte bouge ou change. */
  enchainer(E, fin, libre = false) {
    const n = this._serie = (this._serie || 0) + 1, rev = this.rev, k = this.cleVue();
    this.enCours = true; const stop = () => { this._serie++; this.enCours = false; };
    const suite = () => {
      if (n !== this._serie) return; if (this.geste) return stop(); if (this.game.busy || document.hidden || (!libre && this.rev !== rev) || this.cleVue() !== k) { stop(); this.apprete(); return; }
      const e = E[0]; if (!e) { this.enCours = false; fin(); return; } if (e() !== 'encore') E.shift(); setTimeout(suite, 8);
    };
    suite();
  },
  /** Après chaque dessin : dès que la carte est au repos, on prépare la suite. */
  apprete() {
    // les carreaux du mois suivant, dès que ceux du mois sont là : la saison changera d'un coup
    if (!this.geste && this.season === -1 && this.carreauxOk && this.parCarreaux()) carreauxPrets((this.seasonMonth() + 1) % 12, this.cam.scale * this.dpr, this.vueMonde(0.12));
    const p = this.photos?.[0]; if (p && !p.sale && this._imK !== `${p.mois}|${p.cx}|${p.cy}|${p.s}` && !(this.season >= 0)) { this._imK = `${p.mois}|${p.cx}|${p.cy}|${p.s}`; this.attente = 4; this.imagesMois(p, (p.mois + 1) % 12, p.an + (p.mois === 11 ? 1 : 0)); }
    clearTimeout(this._tGrand); this._tGrand = setTimeout(() => this.faireGrand(), 300);
  },
  faireGrand() {
    const { cam, dpr, game } = this; if (this.geste || !game?.sites || !game.vis || !this.overlayObj) return; if (game.busy || document.hidden) return this.apprete();
    const k = this.cleVue(), G = this.grand, s = cam.scale, strat = this.overlayObj.layer === 'strategique';
    if (!this.monde && !this.flou) return this.faireMonde(k, strat);
    if (G && !G.court && !G.sale && G.k === k && G.rev === this.rev && G.s === s && Math.abs(G.cx - cam.cx) * s < cam.w * 0.15 && Math.abs(G.cy - cam.cy) * s < cam.h * 0.15) return this.faireMonde(k, strat);
    const car = !strat && this.parCarreaux();
    if (car && !carreauxPrets(this.seasonMonth(), s * dpr, this.vueMonde(0.5), () => { if (!this.enCours) this.apprete(); }) && (this.essais = (this.essais || 0) + 1) < 12) { this._tGrand = setTimeout(() => this.faireGrand(), 400); return; }
    this.essais = 0;
    if (!car && !this.flou && !this.vieux && this.photos?.[0] && this.couvre(this.photos[0]) && this.moisSuivant(() => this.faireGrand())) return;
    if (!strat && !car && !this.flou && !this.vieux && this.attente > 0 && this.photos?.[1]?.mois !== (this.seasonMonth() + 1) % 12) { this.attente--; this._tGrand = setTimeout(() => this.faireGrand(), 200); return; }   // les saisons d'abord
    const court = !!this.flou && !strat, m = Math.max(1.15, Math.min(court ? 1.25 : 2, Math.sqrt(9e6 / (cam.w * cam.h * dpr * dpr)))), w = Math.ceil(cam.w * m / 2) * 2, h = Math.ceil(cam.h * m / 2) * 2, P = this.grandVieux || { img: neuve(), sol: neuve() }, C = camera(cam.cx, cam.cy, s, w, h);
    Object.assign(P, { cx: cam.cx, cy: cam.cy, s, w, h, k, court, sale: false, rev: this.rev }); const x = toile(P.img, Math.round(w * dpr), Math.round(h * dpr)), ici = (fn) => () => this.ailleurs(x, C, dpr, fn); this.grandVieux = P;
    const fond = () => { x.fillStyle = '#2a2118'; x.fillRect(0, 0, w, h); }, fini = () => { this.grandVieux = G || null; this.grand = P; if (this.flou || this.vieux) { this.vieux = false; this.finGeste = true; this.draw(); } else this.faireMonde(k, strat); };
    if (strat) return this.enchainer([ici((o) => { this.dessinStrategique(); P.hits = o.hits; })], fini);
    const routes = () => { this.ailleurs(essai, C, dpr, () => this.dessusRoutes()); return this.tcRoad?.pending && ++tours < 60 ? 'encore' : 0; }, essai = toile(this.morceau2 ||= neuve(), 1, 1); let tours = 0;   // tuiles de routes, quelques-unes à la fois
    const clip = (fn) => { x.save(); x.setTransform(dpr * s, 0, 0, dpr * s, dpr * (w / 2 - C.cx * s), dpr * (h / 2 - C.cy * s)); x.beginPath(); x.rect(0, 0, WORLD_W, WORLD_H); x.clip(); fn(); x.restore(); };
    const dessus = [ici(() => { this.dessusLignes(); this.dessusVilles(); toile(P.sol, P.img.width, P.img.height).drawImage(P.img, 0, 0); }), ici(() => this.dessusNoms()), ici((o) => { this.dessusForces(); P.hits = o.hits; })];
    if (car) return this.enchainer([routes, ici(() => { fond(); clip(() => { this.fondBas(); this.pays(); this.fondHaut(); }); x.setTransform(dpr, 0, 0, dpr, 0, 0); this.dessusRoutes(); }), ...dessus], fini);
    // le fond : celui du mois est gardé, il resservira tel quel pour les dessins suivants
    const garde = this.photos?.[0], F = this.photoVieux || { bas: neuve(), haut: neuve() }, mois = this.seasonMonth(), an = this.anFond(); Object.assign(F, { cx: P.cx, cy: P.cy, s, w, h, mois, an, cle: this.cleFond(), sale: false, t: performance.now() }); this.photoVieux = F;
    const f = this.etapesFond(F);
    this.enchainer([
      routes,
      ...f, ici(() => { fond(); clip(() => { this.poserPhoto(F.bas, F, s); this.pays(); }); }), ici(() => { clip(() => this.poserPhoto(F.haut, F, s)); this.dessusRoutes(); }), ...dessus,
    ], () => { if (this.photos && this.fondFige()) { this.photoVieux = garde && this.photos[0] === garde ? garde : null; if (this.photoVieux) this.photos[0] = F; else this.photoVieux = F; } P.sale = F.sale; if (F.sale) this.vieux = true; const sale = F.sale; fini(); if (sale) { this.vieux = true; this.apprete(); } });
  },
  /** Le monde entier en petit : il bouche les bords si l'on va plus loin que la grande image. */
  faireMonde(k, strat) {
    if (this.monde?.k === k) return this.preparer();
    const car = !strat && this.parCarreaux();
    if (car && !carreauxPrets(this.seasonMonth(), 1300 / WORLD_W, [0, 0, WORLD_W, WORLD_H]) && (this.essaisM = (this.essaisM || 0) + 1) < 25) { clearTimeout(this._tGrand); this._tGrand = setTimeout(() => (this.monde ? this.faireMonde(this.cleVue(), this.overlayObj.layer === 'strategique') : this.faireGrand()), 250); return; }
    this.essaisM = 0; const s = 1300 / WORLD_W, w = 1300, h = Math.round(WORLD_H * s), P = this.mondeVieux || { img: neuve() }, C = camera(WORLD_W / 2, WORLD_H / 2, s, w, h), x = toile(P.img, w, h), ici = (fn) => () => this.ailleurs(x, C, 1, () => { x.setTransform(s, 0, 0, s, 0, 0); fn(); });
    this.mondeVieux = P; Object.assign(P, { cx: C.cx, cy: C.cy, s, w, h, k, o: this.overlayObj.layer });
    const E = strat ? [ici(() => this.mondeStrategique())] : [ici(() => this.fondBas()), ici(() => { x.beginPath(); this.pays(); }), ici(() => this.fondHaut())];
    this.enchainer(E, () => { this.mondeVieux = this.monde || null; const neuf = !this.monde; this.monde = P; if (neuf) this.apprete(); else this.preparer(); }, true);
  },
  mondeStrategique() {
    const { ctx } = this, o = this.overlayObj; ctx.fillStyle = '#9db4bd'; ctx.fillRect(0, 0, WORLD_W, WORLD_H); ctx.fillStyle = '#e8ddc0'; ctx.fill(this.landPath, 'evenodd'); ctx.save(); ctx.clip(this.landPath, 'evenodd');
    if (!o.diplo) ctx.drawImage(o.provTint(), 0, 0, WORLD_W, WORLD_H); if (o.fogOn) { ctx.globalAlpha = 0.9; ctx.drawImage(o.unknownMaskTint(), 0, 0, WORLD_W, WORLD_H); } ctx.restore();
  },
};
