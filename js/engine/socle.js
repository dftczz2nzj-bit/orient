// Règles de base partagées par tout le moteur : relief, saison d'une armée, changement de maître d'un lieu, impôts, humeur d'une ville.
import { OCC } from './occupation.js';
import { GC } from './chantiers.js';
import { MOUNTS } from '../data/relief.js';
import { weatherOfSite } from '../climat.js';
import { clamp } from './util.js';

let GRID = null;   // sommets de la carte, rangés par carré d'un degré
const peaks = (lat, lon) => {
  if (!GRID) { GRID = new Map(); for (const [x, y] of MOUNTS) { const k = Math.floor(y) * 1000 + Math.floor(x); let l = GRID.get(k); if (!l) GRID.set(k, l = []); l.push([x, y]); } }
  const c = Math.cos((lat * Math.PI) / 180); let n = 0; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [x, y] of GRID.get((Math.floor(lat) + i) * 1000 + Math.floor(lon) + j) || []) if (Math.hypot((x - lon) * c, y - lat) < 0.7) n++; return n;
};

export const socle = {
  /** Pays de montagne : les sommets dessinés sur la carte autour du lieu. */
  isRough(s) { return (s._rg ??= peaks(s.lat, s.lon) >= 6); },
  /** Pluies de mousson ou crues sur ce lieu, ce mois-ci. */
  isSoaked(s) { const w = weatherOfSite(s, this.month); return w.flood > 0.6 || (w.wet > 0.6 && w.ar < 0.6); },
  /** Ce qu'une armée trouve à manger dans le pays : la récolte aide, les pluies et la neige affament. */
  forageMul(s) { const w = weatherOfSite(s, this.month); return w.snow > 0.5 ? 0.3 : this.isSoaked(s) ? 0.5 : w.harvest >= 1 ? 1.5 : 1; },

  /** Tout changement de maître d'un lieu passe par ici. calm : mois d'agitation ; mood : contentement, au plus (« max »), au moins (« min ») ou exactement ; flee : part des habitants qui s'enfuient. Renvoie la ville d'accueil des fuyards. */
  giveSite(s, to, { calm = 12, mood = 45, how = 'max', flee = 0 } = {}) {
    const was = s.owner; for (const id of [...s.garrison]) this.removeUnit(id);
    s.owner = to || null; s.occ = null; this._ov++; s.siege = null; s.queue = []; s.conquered = to ? calm : 0; s.content = how === 'max' ? Math.min(s.content, mood) : how === 'min' ? Math.max(s.content, mood) : mood;
    if (!to || s.comptoir === to) s.comptoir = null; s.law = s.lawT = null; s.col = s.colC = null; s.course = false; this.dirty = true; this.suivre(s, was, s.owner);
    return flee && was ? this.flee(s, Math.round(s.pop * flee), was) : null;
  },

  // ---------- humeur d'une ville ----------
  /** Ce qui fait le contentement visé : [raison, points]. Le calcul et l'affichage lisent la même liste. */
  moodParts(s) {
    const o = s.owner, p = this.polities[o], L = [['Humeur ordinaire', 50]], add = (n, v) => { if (Math.abs(v) >= 0.05) L.push([n, v]); };
    add(s.food >= 0 ? 'Greniers garnis' : 'Famine', s.food >= 0 ? 8 : -20); add('Vivres venus d’ailleurs', 5 * this.fedOf(s)); add('Quartiers, élites et statuts', this.cultMood(s)); if (s.lv.rel > 0) add('Lieux de culte', 4 + 2 * s.lv.rel);
    add('Avantages du royaume', this.nv(o, 'content')); add(p.tax ? 'Impôts lourds' : 'Impôts légers', [10, 0, -12][p.tax]); add('Gouverneur', this.govBonus(o, s.region, 'order') * 1.5); add('Empire trop vaste', -Math.min(26, Math.max(0, ((p.nsites || 0) - 40) / 9)));
    add('Monuments', this.monumentJoy(s)); if (s.colony) add('Colonie militaire', 10); if (s.aqua) add('Eau de la ville', 4); if (this.ransomed(s)) add('Région rançonnée', -18); if (s.conquered > 0) add('Conquête récente', -Math.min(25, s.conquered)); if (s.occ && this.occupe(s)) add('Occupation étrangère', OCC.humeur); if (s.pillaged > 0) add('Pillage', -15); if (this.gcs?.length && this.enCorvee(s)) add('Corvée des grands travaux', -GC.humeur); if (this._dw?.has(o + '|' + s.region)) add('Percepteurs étrangers', -4); return L;
  },
  moodAim(s) { return this.moodParts(s).reduce((a, x) => a + x[1], 0); },
};
