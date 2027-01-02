import { OCC } from './occupation.js';
import { culte } from '../data/cultes.js';
import { QUAI } from './fleuves.js';
import { REDOUTE } from './commandants.js';
import { stockMax } from './grain.js';
import { COLONY_UP } from './colony.js';
import { POLITIES } from '../data/polities.js';
import { RESOURCES, FOOD_PROD, GOLD_MULT, NAT_CAP } from '../data/resources.js';
import { COST, PORT_COST, WALL_COST, DEF_COST, DEF_BONUS, WALL_BONUS, RELAY_COST, RELAY_TECH, RELAY_MONTHS, RELAY_UP, BUILD_MONTHS, techReq, POP_MAX, displayBuilding, slotName, wallName } from '../data/slots.js';
import { NAVS, navOf, CLASSES, TECH_ART_MIN } from '../data/troops.js';
import { PAYS_EU } from '../data/europe.js';
import { TROOP_NAMES, ART_NAMES, SHIP_NAMES, tierOf } from '../data/cultures.js';
import { weatherOfSite } from '../climat.js';
import { clamp } from './util.js';
import { IRRIG } from './desseins.js';

const AFG = new Set(['kaboul', 'ghazni', 'jalalabad', 'bamiyan', 'faizabad', 'panjshir', 'logar', 'sar_e_sang']);
const TIER_W = [4, 3, 2, 1];
const PORT_GOLD = [0, 2, 4, 6.5, 9, 11.5]; // rendement décroissant : les grands ports ne dominent pas toute l'économie
export const TETE = 1.5;
export const WALL_TECH = [0, 2, 6, 12];

/** Ce qu'il faut pour lever la troupe d'élite d'un peuple : [explication, condition]. */
const SPE = {
  hi: ['Éléphants exploités ou achetés, et une ville ou une forteresse', (L, e) => e && (L.urb >= 1 || L.def >= 1)], pe: ['Urbain de niveau 3 requis', (L) => L.urb >= 3], ar: ['Urbain ou défense de niveau 2 requis', (L) => L.urb >= 2 || L.def >= 2],
  bu: ['Lieu de culte de niveau 2 requis', (L) => L.rel >= 2], eu: ['Port requis', (L) => L.port >= 1], ma: ['Port requis', (L) => L.port >= 1], ja: ['Défense de niveau 2 ou urbain de niveau 3 requis', (L) => L.def >= 2 || L.urb >= 3],
  zh: ['Urbain ou défense de niveau 2 requis', (L) => L.urb >= 2 || L.def >= 2], ko: ['Urbain ou défense de niveau 2 requis', (L) => L.urb >= 2 || L.def >= 2], no: ['Il faut un bâtiment urbain ou de défense', (L) => L.urb >= 1 || L.def >= 1], af: ['Il faut un bâtiment urbain ou de défense', (L) => L.urb >= 1 || L.def >= 1],
};
SPE.mu = SPE.pe; SPE.sk = SPE.bu; SPE.tr = SPE.no;

import { RECH } from './recherche.js';
const CRAFT = 3;
/** Règle nouvelle : les villes se suffisent mais rapportent peu ; la richesse vient des terres, des ateliers et du passage. */
export const VILLE_OR = 0.55, TERRE_OR = 2;
/** Part des habitants qu'il faut pour que le premier lieu de culte soit celui de votre peuple. */
export const CULTE_SIEN = 0.15;
export const economy = {
  inIndia(s) {
    return true; // v2 : toute la carte compte (de Suez au Japon)
  },
  weight(s) { return s.kind === 'pont' ? (s.car ? 0 : 1) : TIER_W[clamp(s.tier, 1, 4) - 1]; },
  /** Points de domination : lieux de l'Inde (tous les lieux si `all`), la moitié pour les protectorats. */
  points(polity, all = false) {
    // totaux de tous les royaumes gardés tant que ni les propriétaires ni les protectorats ne changent
    this.lordOf(polity);
    const C = this._pts;
    if (C && C.v === this._ov && C.lc === this._lc) return C.m.get(polity) || 0;
    const m = new Map();
    for (const s of this.sites) {
      if (!s.owner || this.cachee(s)) continue;
      const w = this.weight(s), l = this.lordOf(s.owner);
      m.set(s.owner, (m.get(s.owner) || 0) + w);
      if (l && l !== s.owner) m.set(l, (m.get(l) || 0) + w / 2);
    }
    this._pts = { v: this._ov, lc: this._lc, m };
    return m.get(polity) || 0;
  },
  /** La culture du lieu de culte. En Afrique, églises chez les Éthiopiens, mosquées ailleurs. */
  culteDe: culte,
  totalPoints() { if (this._tot && this._tot.s === this.sites && this._tot.t === this.t) return this._tot.n; let n = 0; for (const s of this.sites) if (this.inIndia(s) && !this.cachee(s)) n += this.weight(s); this._tot = { s: this.sites, t: this.t, n }; return n; },

  // ---------- avantages nationaux ----------
  refreshNat() {
    this.nat = {};
    const own = new Map(), come = new Map(), add = (m, k, v) => { const l = m.get(k); if (l) l.push(v); else m.set(k, [v]); };
    for (const s of this.sites) if (s.owner && s.res && s.lv.res > 0 && !(s.occ && this.occupe(s))) add(own, s.owner, s.res);
    for (const p of Object.values(this.polities)) for (const r of p.routes || []) if (!r.mk) { const o = this.sites[r.b].owner; if (o) add(come, o, [p.id, r.res]); }
    for (const id of Object.keys(this.polities)) {
      const have = new Set(own.get(id));
      for (const [from, res] of come.get(id) || []) if (!this.atWar(from, id)) have.add(res);   // ce que les marchands lui apportent
      for (const x of this.polities[id].imports || []) if (this.importOk(id, x)) have.add(x.res);
      const out = {};
      for (const r of have) for (const [k, v] of Object.entries(RESOURCES[r].nat)) out[k] = Math.min(NAT_CAP[k] ?? 999, (out[k] || 0) + v);
      const cn = this.courtNat(id); if (cn) for (const k in cn) out[k] = (out[k] || 0) + cn[k];   // grandes charges
      { const pn = this.palaceNat(id); for (const k in pn) out[k] = (out[k] || 0) + pn[k]; }
      { const mt = this.metroNat(id); if (mt) out.techPts = (out.techPts || 0) + mt; }
      { const fg = this.facGifts(id, have); for (const k in fg) out[k] = (out[k] || 0) + fg[k]; }   // factions de cour qui prospèrent
      { const lg = this.legacyBonus(id); for (const k in lg) out[k] = (out[k] || 0) + lg[k]; }   // héritage des grands personnages
      { const cf = this.confNat(id), xp = this.expeNat(id); for (const k in cf) out[k] = (out[k] || 0) + cf[k]; for (const k in xp) out[k] = (out[k] || 0) + xp[k]; }
      out._have = have;
      this.nat[id] = out;
    }
  },
  nv(polity, key) { return (this.nat && this.nat[polity] && this.nat[polity][key]) || 0; },

  // ---------- technologie du royaume ----------
  /** Niveau technique du royaume : moyenne de ses lieux les plus avancés  : un sur cinq, et proportionnellement moins dans un très grand pays. */
  natTech(pid) {
    if (!this._nt || this._nt.t !== this.t || this._nt.v === undefined) this._nt = { t: this.t, v: {} };
    if (this._nt.v[pid] !== undefined) return this._nt.v[pid];
    const ts = this.sites.filter((s) => s.owner === pid && s.kind !== 'pont').map((s) => s.tech).sort((a, b) => b - a);
    const k = Math.max(1, Math.ceil(Math.min(ts.length * 0.2, TETE * Math.sqrt(ts.length))));
    const v = ts.length ? Math.floor(ts.slice(0, k).reduce((a, x) => a + x, 0) / k) : 1;
    return (this._nt.v[pid] = v);
  },
  /** Technologie utilisable sur un lieu : le royaume apporte son savoir aux terres conquises (à 2 niveaux près). */
  effTech(s) { return s.owner ? Math.max(s.tech, this.natTech(s.owner) - 2) : s.tech; },

  // ---------- rapport économique du royaume ----------
  siteParts(s) {
    const P = { craft: 0, taxCity: 0, taxRural: 0, port: 0, resGold: 0, resBase: 0, comptoir: 0, relCost: 0, up: 0, farm: 0, base: 0, need: 0, relFood: 0, ransom: 0 };
    if (s.kind === 'pont') { P.up = this.defUp(s) + RELAY_UP[s.relais || 0] + QUAI.up[s.quai === true ? 1 : s.quai || 0]; return P; }
    const owner = s.owner, pol = owner ? this.polities[owner] : null, cult = owner ? this.cultOf(owner) : s.culture;   // un lieu libre se suffit à lui-même
    const taxF = pol ? [0.8, 1, 1.25][pol.tax] : 1, cf = s.content < 40 ? 0.75 : s.content > 70 ? 1.1 : 1;
    const nat = (k) => (owner ? this.nv(owner, k) : 0);
    const adm = owner ? 1 + 0.02 * this.govBonus(owner, s.region, 'admin') : 1, travail = s.cdt ? 1 + this.workProd(s) : 1;
    P.need = s.pop / 130;   // vivres : en proportion ; l'or par habitant vaut la moitié depuis le doublement de la population
    P.base = (this.regle >= 2 ? 0.9 * Math.max(this.cutBy(s) ? 0 : 0.6, this.dryMul(s)) : 0.85 * this.dryMul(s)) * s.pop / 100 + (s.canal ? 6 : 0) + this.defrVivres(s);
    if (s.lv.urb > 0) P.taxCity = 1.1 * (s.pop / 200) * taxF * cf * (1 + nat('cityGold') / 100) * (cult === 'eu' ? 1.1 : 1) * adm * this.prosMul(s); else P.taxRural = (s.pop / 200) * 0.1 * taxF;
    if (s.lv.urb > 0) P.craft = CRAFT * s.lv.urb * cf * adm * (1 + nat('cityGold') / 100);   // ateliers et marchés : chaque niveau urbain rapporte
    if (this.regle >= 2) { P.taxCity *= VILLE_OR; P.craft *= VILLE_OR; }
    const sav = owner && s.tech ? this.savoirOr(s) : 1; if (s.atel) P.craft += this.atelierOr(s) * cf * adm;
    if (s.lv.port > 0) P.port = PORT_GOLD[s.lv.port] * (1 + (nat('portGold') + nat('trade')) / 100) * (cult === 'eu' ? 1.15 : 1) * adm;
    if (s.lv.res > 0 && s.res) {
      const r = RESOURCES[s.res];
      const rd = this.rendement(s), pc = this.partCouronne(s), px = this.regle >= 2 && !r.food ? 0.4 + 0.6 * this.prixDe(s.region, s.res) : 1;
      if (r.food) P.farm = FOOD_PROD[s.lv.res] * cf * this.harvestMul(s) * rd; else P.resGold = GOLD_MULT[r.cat] * s.lv.res * cf * adm * rd * px * pc * (this.regle >= 2 ? (s.kind === 'ville' ? 1 : TERRE_OR) : 1);
      P.resBase = s.lv.res * (1 + 0.05 * Math.max(0, s.tech - 1)) * cf * adm * pc;
    }
    if (sav !== 1) { P.craft *= sav; P.port *= sav; P.resGold *= sav; }
    if (owner) { const k = 1 + this.govFood(owner, s.region) + nat('farm') / 100 + (s.irr ? IRRIG.gain / 100 : 0); P.base *= k; P.farm *= k; }
    if (travail > 1) for (const k of ['craft', 'taxCity', 'taxRural', 'port', 'resGold', 'resBase', 'farm', 'base']) P[k] *= travail;
    const pris = !!s.occ && !!this.occupe(s);
    if (s.lv.rel > 0) { P.relCost = s.lv.rel * 2; P.relFood = s.lv.rel * Math.min(1, s.pop / 3000); }
    if (s.comptoir) P.comptoir = 6 + 2 * s.lv.port;
    P.up = this.defUp(s) + RELAY_UP[s.relais || 0] + QUAI.up[s.quai === true ? 1 : s.quai || 0] + s.lv.port + (s.colony ? COLONY_UP : 0) + this.soldeCol(s); P.ransom = owner && !pris ? this.ransomGold(s) : 0;
    if (pris) { for (const k of ['craft', 'taxCity', 'taxRural', 'port', 'resGold', 'resBase', 'comptoir', 'relCost']) P[k] = 0; const n = P.need + P.relFood; P.base = Math.min(n, P.base + P.farm); P.farm = Math.max(0, n - P.base); }   // elle vit de ses champs ; ni l'occupant ni l'ancien maître n'en tirent rien, et l'occupant ne la nourrit pas
    return P;
  },
  ecoReport(pid) {
    const p = this.polities[pid];
    const R = { craft: 0, taxCity: 0, taxRural: 0, port: 0, resGold: 0, resBase: 0, comptoir: 0, relCost: 0, up: 0, farm: 0, base: 0, need: 0, relFood: 0, ransom: 0 };
    let pop = 0, grow = 0, famine = 0, starving = 0, unhappy = 0, capped = 0, n = 0, men = 0;
    const bad = [], sitesGold = [], perRes = {}, regions = {};
    for (const s of this.sites) {
      if (s.owner !== pid) continue;
      if (s.kind === 'pont') { R.up += this.siteParts(s).up; continue; } // entretien des ponts
      n++; const P = this.siteParts(s);
      for (const k in R) R[k] += P[k];
      const g = P.craft + P.taxCity + P.taxRural + P.port + P.resGold + P.resBase + P.comptoir + P.ransom - P.relCost - P.up;
      sitesGold.push({ i: s.index, name: s.name, g, food: P.farm + P.base - P.need - P.relFood });
      if (s.res && s.lv.res > 0) { const r = (perRes[s.res] ||= { name: RESOURCES[s.res].name, food: !!RESOURCES[s.res].food, n: 0, gold: 0, farm: 0 }); r.n++; r.gold += P.resGold + P.resBase; r.farm += P.farm; }
      const rg = (regions[s.region] ||= { id: s.region, n: 0, pop: 0, d: 0, gold: 0 }); rg.n++; rg.pop += s.pop; rg.d += s.popD || 0; rg.gold += g;
      pop += s.pop; const d = s.popD || 0;
      if (d > 0) grow += d; else famine += d;
      let why = '';
      if (s.food < 0 || (s.foodNet < 0 && d < 0)) { starving++; why = 'famine'; } else if (s.content < 40) { unhappy++; why = 'mécontentement'; } else if (s.popCap) { capped++; why = 'plafond'; }
      if (why === 'famine' || (why === 'mécontentement' && d <= 0) || d < -2) bad.push({ i: s.index, name: s.name, pop: s.pop, d, why: why || 'levées / pertes', food: s.foodNet });
    }
    bad.sort((a, b) => a.d - b.d); sitesGold.sort((a, b) => b.g - a.g);
    const byCls = {}; let units = 0;
    for (const u of this.units.values()) if (u.owner === pid) { const c = (byCls[u.cls] ||= { n: 0, men: 0, up: 0, merc: 0 }); const up = this.unitUpkeep(u); c.n++; c.men += u.men; c.up += up; if (u.merc) c.merc++; units += up; men += u.men; }
    let gens = 0, ng = 0; for (const g of this.gen.values()) if (g.owner === pid && g.status !== 'dead') { gens += this.salaryOf(g); ng++; }
    let tribIn = 0, tribOut = 0;
    for (const pr of this.pairs.values()) if (pr.lord && this.polities[pr.vassal]) { const tr = Math.max(0, this.polities[pr.vassal].income) * 0.1; if (pr.lord === pid) tribIn += tr; if (pr.vassal === pid) tribOut += tr; }
    const grant = n <= 8 ? 8 * n : 0, dom = p.dom || 0;
    const listed = R.craft + R.taxCity + R.taxRural + R.port + R.resGold + R.resBase + R.comptoir + R.ransom - R.relCost - R.up + grant + dom;
    const trade = (p.trade || 0) - tribIn - (p.grainIn || 0) + (p.grainOut || 0);
    return {
      sites: n, natTech: this.natTech(pid), men,
      gold: { ...R, trade, tribIn, tribOut, admin: p.admin || 0, road: p.roadC || 0, units, gens, ng, grant, dom, grainIn: p.grainIn || 0, grainOut: p.grainOut || 0, income: p.income, upkeep: p.upkeep, court: p.court || 0, metro: p.metroC || 0, debt: p.debtC || 0, dipIn: (p.dipIn || 0) - (p.tollIn || 0), toll: p.tollIn || 0, dipOut: p.dipOut || 0, emb: p.embC || 0, imp: p.impC || 0, other: p.income - listed, net: p.income - p.upkeep - (p.court || 0) - (p.metroC || 0) + (p.trade || 0) + (p.dipIn || 0) - (p.dipOut || 0) - (p.embC || 0) - (p.impC || 0) - (p.debtC || 0) },
      byCls, perRes: Object.values(perRes).sort((a, b) => b.gold + b.farm - a.gold - a.farm),
      top: sitesGold.slice(0, 5), worst: sitesGold.slice(-3).reverse(), regions: Object.values(regions).sort((a, b) => b.pop - a.pop),
      food: { farm: R.farm, base: R.base, need: R.need, relFood: R.relFood, net: p.foodNet, granary: p.granary || 0, cap: this.granCap(pid) },
      pop: { total: pop, delta: [...this.sites].filter((s) => s.owner === pid && s.kind !== 'pont').reduce((a, s) => a + (s.popD || 0), 0), grow, famine, starving, unhappy, capped },
      bad: bad.slice(0, 10),
    };
  },
  /** récoltes et vendanges : vivres abondants au mois de récolte de la région, plus maigres entre deux (moyenne annuelle ≈ 1) */
  harvestMul(s) { const h = weatherOfSite(s, this.month).harvest; return (h >= 1 ? 1.7 : h > 0 ? 1.15 : 0.85) * this.dryMul(s); },
  // ---------- économie d'un lieu ----------
  siteEco(s) {
    const out = { gold: 0, food: 0, up: 0, tech: 0 };
    if (s.kind === 'pont') { out.up = this.defUp(s) + RELAY_UP[s.relais || 0] + QUAI.up[s.quai === true ? 1 : s.quai || 0]; return out; }
    const owner = s.owner;
    const P = this.siteParts(s); out.gold = P.craft + P.taxCity + P.taxRural + P.port + P.resGold + P.resBase + P.comptoir + P.ransom - P.relCost; out.food = P.base + P.farm - P.need - P.relFood; out.up = P.up;
    if (s.lv.rel > 0) out.tech += this.cultePts(s) * (1 + (owner ? this.nv(owner, 'techPts') : 0) / 100);
    if (s.qs && this._ct) for (const q of s.qs) if (q.c !== s.culture && (this._ct[q.c] || 0) > s.tech + 1) out.tech += 0.8 * Math.min(0.5, q.n);   // des savoirs venus d'ailleurs
    if (s.occ && this.occupe(s)) out.tech = 0;
    return out;
  },

  /** Variation mensuelle d'un emplacement entre deux niveaux (or, vivres, technologie, entretien). */
  effectBetween(s, cat, from, to) {
    const get = () => (cat === 'wall' ? s.wall : s.lv[cat]);
    const set = (v) => { if (cat === 'wall') s.wall = v; else s.lv[cat] = v; };
    const keep = get();
    set(from); const a = this.siteEco(s); set(to); const b = this.siteEco(s); set(keep);
    return { gold: b.gold - a.gold, food: b.food - a.food, tech: b.tech - a.tech, up: b.up - a.up };
  },
  /** Texte court : ce que rapporte le passage d'un niveau à un autre. */
  effectText(s, cat, from, to) { return this.effectWords(this.effectBetween(s, cat, from, to), cat, from, to); },
  /** Gain total si plusieurs lieux passent ensemble d'un niveau au suivant. */
  effectSum(sites, cat, from, to) {
    const e = { gold: 0, food: 0, tech: 0, up: 0 };
    for (const s of sites) { const d = this.effectBetween(s, cat, from, to); for (const k in e) e[k] += d[k]; }
    return this.effectWords(e, cat, from, to);
  },
  effectWords(e, cat, from, to) {
    const f = (v) => (v > 0 ? '+' : '−') + Math.abs(v).toFixed(Math.abs(v) < 10 ? 1 : 0).replace('.', ',');
    const out = [];
    if (Math.abs(e.gold) >= 0.05) out.push(`${f(e.gold)} or`);
    if (Math.abs(e.food) >= 0.05) out.push(`${f(e.food)} vivres`);
    if (Math.abs(e.tech) >= 0.005) out.push(`${f(e.tech * 12)} tech/an`);
    if (e.up >= 0.05) out.push(`${f(-e.up)} entretien`);
    if (cat === 'urb') out.push(`pop. max ${POP_MAX[to]} (plus d'impôts et de recrues)`);
    if (cat === 'def') out.push(`défense +${Math.round(100 * (DEF_BONUS[to] - DEF_BONUS[from]))} %`, `garnison ${Math.max(2, 2 * to)}`, `siège +${to - from} mois`);
    if (cat === 'wall') out.push(`défense +${Math.round(100 * (WALL_BONUS[to] - WALL_BONUS[from]))} %`, `siège +${to - from} mois`);
    if (cat === 'port' && from === 0) out.push('flottes et commerce maritime');
    if (cat === 'rel') out.push('ordre et culture locale');
    return out.join(' · ') || 'effet indirect';
  },

  unitUpkeep(u) {
    const base = (u.cls === 'ship' ? navOf(u).up : 1) * CLASSES[u.cls].up * (u.men / CLASSES[u.cls].men);
    const nat = this.nv(u.owner, 'upkeep');
    // en guerre, plein tarif en campagne ; en paix, tout coûte moitié moins : une armée prête ne ruine plus
    const solde = (u.force ? 1 : u.site != null && this.sites[u.site].colony ? 0.2 : 0.5) * (this.warring?.has(u.owner) ? 1 : 0.5);
    const chantiers = u.site != null && this.sites[u.site].cdt ? 1 - this.workUp(this.sites[u.site]) : 1;
    return base * solde * chantiers * (u.cls === 'ship' ? 1 : this.surArmee(u.owner)) * (1 + nat / 100) * (u.merc ? 1.0 : 1);
  },


  /** Revenus, dépenses, solde des royaumes (sans modifier l'état). */
  economyPreview() {
    this.defCompte();
    this.refreshNat(); this._amb = null; this.findCuts();
    this.warring = new Set(); for (const pr of this.pairs.values()) if (pr.war) { this.warring.add(pr.a); this.warring.add(pr.b); }
    for (const p of Object.values(this.polities)) { p.income = 0; p.foodNet = 0; p.upkeep = 0; p.trade = 0; }
    for (const s of this.sites) {
      const e = this.siteEco(s);
      s.gold = e.gold; s.foodNet = e.food; s.techGain = e.tech;
      if (s.owner && this.polities[s.owner]) {
        const p = this.polities[s.owner];
        p.income += e.gold - e.up; p.foodNet += e.food;
      }
    }
    for (const p of Object.values(this.polities)) { p.nsites = 0; p.admin = 0; }
    const cnt = {}; for (const s of this.sites) if (s.owner && s.kind !== 'pont') cnt[s.owner] = (cnt[s.owner] || 0) + 1;
    for (const [id, n] of Object.entries(cnt)) if (this.polities[id]) { this.polities[id].nsites = n; this.polities[id].admin = n > 12 ? (n <= 60 ? 0.0125 * n * n : 45 + 2.5 * (n - 60)) : 0; this.polities[id].upkeep += this.polities[id].admin; }
    for (const [id, n] of Object.entries(cnt)) if (this.polities[id] && n <= 8) this.polities[id].income += 8 * n; for (const p of Object.values(this.polities)) if (p.dom && cnt[p.id]) p.income += p.dom; // dons, tributs et petit commerce : un petit royaume ne s'effondre pas
    for (const u of this.units.values()) if (this.polities[u.owner]) this.polities[u.owner].upkeep += this.unitUpkeep(u);
    for (const g of this.gen.values()) if (g.owner && g.status !== 'dead' && this.polities[g.owner]) this.polities[g.owner].upkeep += this.salaryOf(g);
    for (const pr of this.pairs.values()) if (pr.lord && this.polities[pr.vassal]) {
      const tribute = Math.max(0, this.polities[pr.vassal].income) * 0.1;
      this.polities[pr.vassal].upkeep += tribute; this.polities[pr.lord].trade += tribute;
    }
    this.roadUpkeep(); this.pactFlows(); this.tradeFlows(); this.importFlows(); this.embFlows(); this.envCheck();
    for (const p of Object.values(this.polities)) { p.court = p.alive ? this.courtCost(p.id) : 0; p.metroC = p.alive ? this.metroCost(p.id) : 0; p.debtC = p.debts?.length || p.conc?.length ? this.debtPay(p.id) + this.concPay(p.id) : 0; p.net = p.income + p.trade + p.dipIn - p.dipOut - p.upkeep - p.court - p.metroC - p.embC - p.impC - p.debtC; }
  },
  /** Un royaume commence toujours avec un budget qui tient : le domaine du souverain comble l'écart, des unités partent si cela ne suffit pas. */
  fairStart() {
    const net = (p) => p.net + this.metroSub(p.id), L = Object.values(this.polities).filter((p) => this.countOwned(p.id)); let cut = false;
    for (const p of L) { p.dom = Math.ceil(clamp(8 - net(p), 0, 60)); let miss = 8 - net(p) - p.dom; for (const u of [...this.units.values()].filter((u) => u.owner === p.id && u.force).sort((a, b) => this.unitUpkeep(b) - this.unitUpkeep(a))) { if (miss <= 0) break; const f = this.forces.get(u.force); if (f.units.length <= 2) continue; miss -= this.unitUpkeep(u); f.units = f.units.filter((x) => x !== u.id); this.removeUnit(u.id); cut = true; } }
    return cut;
  },
  incomeOf(polity) { const p = this.polities[polity]; return p ? Math.round(p.net || 0) : 0; },

  // ---------- construction ----------
  buildCostOf(polity, cat, lv, site) {
    const base = cat === 'wall' ? WALL_COST[lv] : cat === 'relais' ? RELAY_COST[lv] : cat === 'quai' ? QUAI.cost[lv] : cat === 'port' ? PORT_COST[lv] : cat === 'def' ? DEF_COST[lv] : COST[lv];
    const bonus = this.nv(polity, 'buildCost') - this.govBonus(polity, site.region, 'build') * 2 - (cat === 'relais' || cat === 'quai' ? 0 : this.confBatir(site)) - this.confChantier(polity, cat);
    return Math.max(10, Math.round(base * (1 + bonus / 100)));
  },
  /** Retourne { ok, reason, cost, months } pour construire ou améliorer. */
  canBuild(i, cat, lv, polity = this.player) {
    const s = this.sites[i];
    const no = (reason) => ({ ok: false, reason });
    if (!s || !(s.owner === polity || ((cat === 'quai' || cat === 'relais') && this.aMoi(s, polity)))) return no('Ce lieu n’est pas à vous'); if (s.fermee && (cat === 'def' || cat === 'wall')) return no('Place fermée : rouvrez-la d’abord'); if (s.occ && cat !== 'def' && cat !== 'wall' && this.occupe(s)) return no('Territoire occupé : rien que des défenses avant la paix');
    if (cat !== 'relais' && cat !== 'quai' && this.vierge(s)) return no('Terre à mettre en valeur d’abord');
    if (cat === 'wall') {
      if (s.lv.def < 1) return no('Il faut un bâtiment de défense');
      if (lv !== s.wall + 1 || lv > 3) return no('Niveau invalide');
      if (this.effTech(s) < WALL_TECH[lv]) return no(`Technologie ${WALL_TECH[lv]} requise`);
    } else if (cat === 'quai') {
      if (!this.riverOf(i)) return no('Pas de fleuve navigable ni de lac ici');
      if (lv <= this.quaiLv(i)) return no(s.quai ? 'Déjà bâti' : 'Le port en tient lieu'); if (lv !== this.quaiLv(i) + 1 || lv > 3) return no('Niveau invalide');
      if (this.effTech(s) < QUAI.tech[lv]) return no(`Technologie ${QUAI.tech[lv]} requise`);
    } else if (cat === 'relais') {
      if (s.kind === 'mer') return no('Il faut être à terre');
      if (lv !== (s.relais || 0) + 1 || lv > 3) return no('Niveau invalide');
      if (this.effTech(s) < RELAY_TECH[lv]) return no(`Technologie ${RELAY_TECH[lv]} requise`);
    } else {
      const cur = s.lv[cat];
      if (lv !== cur + 1 || lv > 5) return no('Niveau invalide');
      if (s.kind === 'pont' && cat !== 'def') return no(s.ft ? 'Un fort ne reçoit que des défenses' : 'Un pont ne reçoit que des défenses');
      if (cat === 'res' && !s.res) return no('Pas de ressource ici');
      if (cat === 'res' && cur === 0 && this.friche(s)) return no('Terre à mettre en valeur');
      if (cat === 'res' && lv > this.resMax(s)) return no(s.gis ? 'Gisement trop petit pour aller plus loin' : s.kind === 'ville' ? 'Les environs de la ville ne donnent pas plus' : 'Le sol ne donne pas plus : amenez l’eau');
      if (cat === 'port' && !s.coastal) return no('Lieu non côtier');
      const enCours = s.queue.filter((q) => q.kind === 'build' && q.cat !== 'port' && q.cat !== 'wall' && q.cat !== 'relais' && q.cat !== 'quai' && s.lv[q.cat] === 0).length;   // les chantiers en cours réservent leur emplacement
      if (cur === 0 && cat !== 'port' && this.freeSlots(s) - enCours <= 0) return no('Aucun emplacement libre');
      if (this.effTech(s) < techReq(cat, lv)) return no(`Technologie ${techReq(cat, lv)} requise`);
      if (cat === 'urb' && lv >= 2 && s.pop < 0.6 * POP_MAX[lv - 1]) return no('Population insuffisante');
    }
    if (s.queue.some((q) => q.kind === 'build' && q.cat === cat)) return no('Chantier en cours');
    if (cat !== 'wall' && cat !== 'relais' && cat !== 'quai' && cat !== 'res' && cat !== 'urb' && cat !== 'rel' && cat !== 'def' && cat !== 'port') return no('Catégorie inconnue');
    const cost = this.buildCostOf(polity, cat, lv, s);
    return { ok: true, cost, months: cat === 'quai' ? QUAI.months[lv] : cat === 'relais' ? RELAY_MONTHS[lv] : BUILD_MONTHS[lv] };
  },
  build(i, cat, polity = this.player) {
    const s = this.sites[i];
    if (!s) return false;
    const lv = this.lvOf(s, cat) + 1;
    const c = this.canBuild(i, cat, lv, polity);
    if (!c.ok || this.polities[polity].gold < c.cost) return false; this.prendrePied([i], polity);
    this.polities[polity].gold -= c.cost;
    s.queue.push({ kind: 'build', cat, lv, left: c.months, cost: c.cost });
    this.recompute(); this.emit(false);
    return true;
  },
  /** Rase un emplacement (sans remboursement) : le bâtiment disparaît et l'emplacement redevient libre. */
  demolish(i, cat, polity = this.player) {
    const s = this.sites[i];
    if (!s || s.owner !== polity) return false;
    if (cat === 'wall') { if (!s.wall) return false; s.wall = 0; }
    else if (cat === 'relais') { if (!s.relais) return false; s.relais = 0; }
    else if (cat === 'quai') { if (!s.quai) return false; s.quai = false; }
    else {
      if (!s.lv[cat]) return false;
      s.lv[cat] = 0;
      if (cat === 'def') s.wall = 0;
    }
    s.queue = s.queue.filter((q) => !(q.kind === 'build' && (q.cat === cat || (cat === 'def' && q.cat === 'wall'))));
    s.building = displayBuilding(s);
    this.recompute(); this.emit(false);
    return true;
  },
  cancelQueue(i, k) {
    const s = this.sites[i]; const q = s.queue[k];
    if (!q || s.owner !== this.player) return;
    this.polities[this.player].gold += Math.round(q.cost * 0.5);
    if (q.kind === 'recruit') this._arm = null;
    if (q.kind === 'recruit') for (const [j, n] of q.from || [[i, q.men]]) { const x = this.sites[j]; x.reserve += n; if (q.cult) this.addPeople(x, q.cult, n); else x.pop += n; }
    s.queue.splice(k, 1); this.emit(false);
  },

  /** Retient qui a bâti un ouvrage sans habitants (fort, pont, quai, carrefour) : { p: royaume, c: sa culture }. Il garde ce style s'il change de maître. */
  marquerBati(s, pid = s.owner) { if (s.kind === 'pont' && pid && POLITIES[pid]) s.bati = { p: pid, c: this.cultOf(pid) }; },
  /** Ceux qui n'ont pas encore de bâtisseur connu (début de partie, ancienne sauvegarde) : leur maître du moment. */
  batisseurs() { for (const s of this.sites) if (s.kind === 'pont' && !s.bati && s.owner && (s.foundee || s.lv.def > 0)) this.marquerBati(s); },
  /** Niveau actuel d'un ouvrage, qu'il prenne ou non un emplacement. */
  lvOf(s, cat) { return cat === 'wall' ? s.wall : cat === 'relais' ? s.relais || 0 : cat === 'quai' ? this.quaiLv(s.index) : s.lv[cat]; },
  slotLabel(s, cat) {
    const lv = this.lvOf(s, cat);
    if (cat === 'wall') return wallName(lv, this.paysEu(s.owner));
    if (cat === 'relais') return 'Relais d’étape';
    if (cat === 'quai') return 'Embarcadère';
    if (s.bati) return slotName(cat, lv, { culture: s.bati.c, owner: s.bati.c, res: s.res, pays: s.bati.p });
    const owner = s.owner ? this.cultOf(s.owner) : 'hi';
    return slotName(cat, lv, { culture: cat === 'rel' ? this.culteDe(s) : s.culture, owner, res: s.res, pays: s.owner });
  },

  // ---------- troupes ----------
  /** La puissance européenne qui donne ses mots à ce royaume, ou null ; une cour qui change de culture les perd. */
  paysEu(pid) { return pid && PAYS_EU[pid] && this.cultOf(pid) === 'eu' ? pid : null; },
  unitName(u) {
    const E = u.cls === 'art' || (u.cls !== 'ship' && u.cult !== 'eu') ? null : PAYS_EU[this.paysEu(u.owner)]; if (E) return u.cls === 'spe' ? E.spe : E[u.cls === 'ship' ? (E[u.nav] ? u.nav : 'gue') : u.cls][tierOf(u.tech)];
    if (u.cls === 'art') return ART_NAMES[tierOf(u.tech)];
    if (u.cls === 'ship') return (NAVS[u.nav]?.names || SHIP_NAMES)[tierOf(u.tech)];
    if (u.cls === 'spe') return TROOP_NAMES[u.cult].spe;
    return TROOP_NAMES[u.cult][u.cls][tierOf(u.tech)];
  },
  /** « ship:leg » désigne un type de navire ; sans précision, c'est un navire de guerre. */
  recruitCost(polity, cls, site, merc = false) {
    const nav = cls.split(':')[1]; cls = cls.split(':')[0]; let c = CLASSES[cls].cost * (cls === 'ship' ? navOf({ nav }).cost : 1);
    const key = { cav: 'cavCost', art: 'artCost', ship: 'shipCost' }[cls];
    if (key) c *= 1 + this.nv(polity, key) / 100;
    if (merc) c *= 2 * (1 + this.nv(polity, 'mercCost') / 100 * 0.5);
    return Math.round(c);
  },
  /** Les lieux d'une province qui fournissent des recrues, et le total de leurs hommes disponibles. */
  levyTowns(pid, region) { return this.sites.filter((x) => x.owner === pid && x.region === region && x.kind !== 'pont' && !x.siege && !(x.occ && this.occupe(x))); },
  levyPool(pid, region) { return this.levyTowns(pid, region).reduce((a, x) => a + Math.max(0, x.reserve), 0); },
  recruitReq(i, full, polity = this.player, forced = false, cult = null) {
    const cls = full.split(':')[0], nav = full.split(':')[1];
    const s = this.sites[i];
    if (!s || s.owner !== polity) return 'Ce lieu n’est pas à vous';
    if (s.kind === 'pont') return 'Impossible sur un pont'; if (s.occ && this.occupe(s)) return 'Territoire occupé : pas de levée avant la paix';
    const L = s.lv, Q = cult && s.qs ? this.quarter(s, cult) : null; if (cult && s.qs && !Q) return 'Aucun habitant de cette culture ici';
    const ok = {
      inf: L.urb >= 1 || L.def >= 1,
      cav: L.urb >= 3 || (s.res === 'chevaux' && L.res >= 1),
      art: L.def >= 2 && this.effTech(s) >= TECH_ART_MIN,
      ship: L.port >= (nav === 'leg' || nav === 'tra' ? 1 : 2),
      spe: SPE[cult || s.culture]?.[1](L, this.nv(polity, 'elephants') > 0),
    }[cls];
    if (!ok) return {
      inf: 'Il faut un bâtiment urbain ou de défense', cav: 'Urbain de niveau 3 ou haras requis', art: `Défense 2 et technologie ${TECH_ART_MIN} requises`,
      ship: nav === 'leg' || nav === 'tra' ? 'Port requis' : 'Port de niveau 2 requis', spe: SPE[cult || s.culture]?.[0] || 'Aucune spécialité ici',
    }[cls];
    const men = CLASSES[cls].men;
    if (cls !== 'ship') { const A = this.armee(polity); if (A.men + men > A.max) return 'Votre pays ne peut pas porter plus de soldats'; }
    const cap = forced ? 2 : 1;
    if (s.siege && !forced) return 'Lieu assiégé';
    if (this.levyPool(polity, s.region) * cap < men) return 'Réserve d’hommes insuffisante dans la province';
    if (s.content < 40 && !forced) return 'Contentement trop bas';
    if (Q && Q.n * s.pop < 0.25 * men) return 'Quartier trop peu peuplé'; if (Q && Q.m < 30 && !forced) return 'Ce quartier refuse de servir';
    const cnt = s.queue.filter((q) => q.kind === 'recruit').length;
    if (cnt >= this.levySlots(s)) return 'Capacité de recrutement atteinte ce mois-ci';
    if (this.polities[polity].gold < this.recruitCost(polity, full, s)) return 'Or insuffisant';
    return null;
  },
  /** Combien de levées un lieu peut préparer en même temps. */
  levySlots(s) { return Math.max(4, Math.max(s.lv.urb, s.lv.def, s.lv.port) + 1); },
  recruit(i, cls, polity = this.player, forced = false, cult = null) {
    if (!this.sites[i]) return false;
    if (this.recruitReq(i, cls, polity, forced, cult)) return false;
    const s = this.sites[i]; const c = CLASSES[cls.split(':')[0]];
    const cost = this.recruitCost(polity, cls, s);
    this.polities[polity].gold -= cost;
    const Q = cult && s.qs ? this.quarter(s, cult) : null, xp = Q && Q.p >= 65 && cls !== 'ship' ? 0.8 : 0, from = [];
    // la ville donne ce qu'elle a, le reste vient des autres lieux de la province, les mieux pourvus d'abord
    let left = c.men; for (const x of [s, ...this.levyTowns(polity, s.region).filter((x) => x !== s).sort((a, b) => b.reserve - a.reserve)]) { const n = Math.min(left, Math.max(0, x.reserve)); if (n <= 0) continue; x.reserve -= n; left -= n; from.push([x.index, n]); if (cult && x.qs && this.quarter(x, cult)) this.takePeople(x, cult, n); else x.pop = Math.max(20, x.pop - n); if (left <= 0) break; }
    if (forced) { s.content -= 10; }
    if (cls.split(':')[0] !== 'ship' && this._arm?.M?.[polity]) this._arm.M[polity].men += c.men;
    s.queue.push({ kind: 'recruit', cls, left: c.months, men: c.men, cost, from, ...(Q ? { cult, xp } : {}) });
    this.recompute(); this.emit(false);
    return true;
  },
  /** Mercenaires pour le joueur : deux fois plus chers, sur place tout de suite, sans puiser dans la réserve ; l'armée ne dépasse pas ce que le pays peut porter (30 % des habitants). */
  mercReq(i, full, pid = this.player) {
    const cls = full.split(':')[0], nav = full.split(':')[1];
    const s = this.sites[i]; if (!s || s.owner !== pid || s.kind === 'pont') return 'Impossible ici'; const L = s.lv;
    if (!(cls === 'inf' ? L.urb >= 1 || L.def >= 1 : cls === 'cav' ? L.urb >= 3 : cls === 'art' ? L.def >= 2 && this.effTech(s) >= TECH_ART_MIN : cls === 'ship' ? L.port >= (nav === 'gue' ? 2 : 1) : false)) return 'Bâtiment insuffisant';
    if (s.siege) return 'Lieu assiégé'; const A = this.armee(pid);
    if (cls !== 'ship' && A.men + CLASSES[cls].men > A.max) return 'Votre pays ne peut pas porter plus de soldats'; if (this.polities[pid].gold < this.recruitCost(pid, full, s, true)) return 'Or insuffisant'; return null;
  },
  hireMerc(i, cls, pid = this.player) { if (this.mercReq(i, cls, pid)) return false; const s = this.sites[i]; this.polities[pid].gold -= this.recruitCost(pid, cls, s, true); this.makeUnit(pid, cls, s, { merc: true }); this.recompute(); this.emit(false); return true; },
  makeUnit(owner, cls, site, opts = {}) {
    let nav = opts.nav || cls.split(':')[1]; cls = cls.split(':')[0]; if (cls === 'ship' && !nav) nav = ['gue', 'leg', 'gue', 'leg', 'tra'][(this._navN = (this._navN || 0) + 1) % 5];   // l'ordinateur panache
    const c = CLASSES[cls];
    const eu = opts.cult === 'eu';
    const id = this.newId('u');
    const u = {
      id, owner, cls, cult: opts.cult || site.culture, tech: opts.tech || site.tech, men: c.men, max: c.men,
      origin: site ? site.index : null, vet: opts.vet || 0, site: site ? site.index : null, force: null, merc: !!opts.merc,
    };
    if (nav && cls === 'ship') u.nav = nav; if (eu && !opts.tech) u.tech = site.tech;
    this.units.set(id, u);
    if (site) site.garrison.push(id);
    return u;
  },
  garrisonCap(s) { return Math.max(20 + 20 * s.lv.def, s.depot ? 200 : 0, s.rang ? Math.ceil(this.wanted(s) / 300) + this.wantedNav(s) + 10 : 0) + (s.redoutes || 0) * REDOUTE.places; },   // de quoi loger une armée entière, même dans un bourg
  garrisonUnits(s) { return s.garrison.map((id) => this.units.get(id)).filter(Boolean); },
  disband(uid) { return this.demobilize([uid]); },
  /** Renvoie des unités chez elles. La moitié des hommes du pays retrouve son foyer ; les mercenaires, eux, repartent. */
  demobilize(ids) {
    const out = { units: 0, men: 0, up: 0 };
    for (const uid of ids) {
      const u = this.units.get(uid); if (!u) continue;
      const home = !u.merc && u.origin != null ? this.sites[u.origin] : null;
      out.units++; out.men += u.men; out.up += this.unitUpkeep(u);
      if (home && home.owner === u.owner) { this.addPeople(home, u.cult, Math.round(u.men * 0.5)); home.reserve = Math.min(home.reserve + Math.round(u.men * 0.5), Math.max(home.reserve, Math.round(home.pop * 0.1 + 400))); }
      this.removeUnit(uid);
    }
    if (out.units) { this.recompute(); this.emit(true); }
    return out;
  },
  /** Les mercenaires d'un royaume, ou d'une seule force. */
  mercIds(fid = null, pid = this.player) { return [...this.units.values()].filter((u) => u.owner === pid && u.merc && (fid == null || u.force === fid)).map((u) => u.id); },
  upkeepOf(ids) { return ids.reduce((a, id) => { const u = this.units.get(id); return a + (u ? this.unitUpkeep(u) : 0); }, 0); },
  removeUnit(uid) {
    const u = this.units.get(uid);
    if (!u) return;
    if (u.site != null) { const s = this.sites[u.site]; s.garrison = s.garrison.filter((x) => x !== uid); }
    if (u.force) { const f = this.forces.get(u.force); if (f) { f.units = f.units.filter((x) => x !== uid); if (!f.units.length) this.removeForce(f.id); } }
    this.units.delete(uid);
  },

  regionCfg(polity, region) {
    const p = this.polities[polity];
    return p.gov[region] || (p.gov[region] = { gov: null, pct: 0, prio: 'bal', locks: [], carry: 0, auto: false });
  },

  // ---------- traitement mensuel de l'économie ----------
  monthEconomy(notes) {
    const month = this.month;
    this.refreshNat(); this.countMonuments(); this._dw = new Set(); for (const p of this.pairs.values()) if (p.diwani) for (const d of p.diwani) this._dw.add((d.by === p.a ? p.b : p.a) + '|' + d.region);
    // grenier national : l'État stocke une part de l'excédent de vivres, qui ravitaille les armées en campagne
    for (const p of Object.values(this.polities)) {
      if (!p.alive) continue;
      const cap = this.granCap(p.id);
      p.granary = Math.max(0, Math.min(cap, (p.granary || 0) * 0.99)); p.granRoom = cap - p.granary;
    }
    for (const s of this.sites) {
      if (s.kind === 'pont' && !s.owner) continue;
      const owner = s.owner;
      const e = this.siteEco(s);
      s.gold = e.gold; s.foodNet = e.food;
      // chantiers
      for (let k = s.queue.length - 1; k >= 0; k--) {
        const q = s.queue[k];
        if ((q.gc && !this.gcFeu(q, q.left)) || --q.left > 0) continue;
        s.queue.splice(k, 1);
        if (q.kind === 'build') {
          if (q.cat === 'wall') s.wall = q.lv; else if (q.cat === 'relais') s.relais = q.lv; else if (q.cat === 'quai') s.quai = q.lv > 1 ? q.lv : true; else { if (q.cat === 'def' && !s.lv.def && !s.ft) this.marquerBati(s); s.lv[q.cat] = q.lv; } if (['relais', 'quai', 'port'].includes(q.cat)) this.voieNeuve(s.index);
          if (q.cat === 'rel' && q.lv === 1) s.relC = owner && this.shareOf(s, s.culture) < 0.999 && this.shareOf(s, this.cultOf(owner)) >= CULTE_SIEN ? this.cultOf(owner) : s.culture;   // trop peu des vôtres : on bâtit pour les gens du lieu
          s.building = displayBuilding(s);
          if (owner === this.player) notes.push({ type: 'build', site: s.index, fait: q.cat, text: `${s.name} : ${this.slotLabel(s, q.cat)} terminé` });
        } else if (q.kind === 'monument') { this.finishMonument(s, notes);
        } else if (q.kind === 'faubourg') { this.finirFaubourg(s, notes);
        } else if (q.kind === 'atelier') { s.atel = q.k; if (s.owner === this.player) notes.push({ type: 'build', site: s.index, text: `${s.name} : l’atelier ouvre ses portes` });
        } else if (q.kind === 'deriv' || q.kind === 'digue' || q.kind === 'aqueduc') { this.eauFinie(s, q.kind, notes);
        } else if (q.kind === 'irrig') { s.irr = 1; if (s.owner === this.player) notes.push({ type: 'build', site: s.index, text: `${s.name} : l’eau arrive dans les champs` });
        } else if (q.kind === 'recruit') {
          const vet = s.vets >= q.men ? 1 : 0; if (vet) s.vets -= q.men;
          const u = this.makeUnit(owner, q.cls, s, { vet, cult: q.cult }); if (!vet && q.xp) this.addXp(u, q.xp);
          if (owner === this.player) notes.push({ type: 'recruit', site: s.index, unite: this.unitName(u), men: u.cls === 'ship' ? 0 : u.men, text: `${s.name} : ${this.unitName(u)} prête` });
        }
        this.dirty = true;
      }
      if (!owner) { this.growSite(s, e); continue; }
      const pol = this.polities[owner];
      // technologie
      const diffusion = this.techDiffusion(s);
      // personne ne rattrape tout seul ; devancer son siècle coûte de plus en plus cher, sans limite
      s.techPts += (e.tech + diffusion + this.techMetro(s)) * (1 + this.coopMois(owner) / 100) * this.techAllure(s) * this.savoirMult(owner);
      if (s.tech < this.natTech(owner) - 2) s.techPts += RECH.conquis; // les terres conquises rattrapent le royaume
      const techCost = this.techCout(s.tech);
      if (s.tech < 50 && s.techPts >= techCost) { s.techPts -= techCost; s.tech++; if (owner === this.player && s.lv.rel) notes.push({ type: 'tech', site: s.index, text: `${s.name} : technologie niveau ${s.tech}` }); }
      // nourriture
      if (e.food > 0 && pol.granRoom > 0 && s.food > 1.5 * s.pop / 130) { const g = Math.min(e.food * 0.5, pol.granRoom); pol.granary += g; pol.granRoom -= g; s.food += e.food - g; } else s.food += e.food;   // un vivre va au grenier d'État ou reste en ville, jamais les deux
      this.growSite(s, e);
      if (this.ransomed(s)) s.pop = Math.round(s.pop * 0.994);   // région rançonnée : elle se vide
      const target = this.moodAim(s); if (s.colony) this.colonyMonth(s, pol, notes); if (s.pillaged > 0) s.pillaged--;
      s.content = clamp(s.content + clamp(target - s.content, -3, 2), 0, 100);
      if (s.conquered > 0 && !(s.occ && this.occupe(s))) s.conquered--;
      // ordre et révolte
      s.order = this.orderPts(s);
      const need = (s.pop / 2000) * 3 + this.hostile(s) - this.govBonus(owner, s.region, 'order') * 0.5;
      if (s.content < 20 && s.order < need && (pol.nsites || 0) > 2 && this.rand() < 0.04) this.revolt(s, notes); // un dernier bastion ne se soulève pas
      // vétérans et réserve
      if (s.milU > 0) s.milU = s.milU < 3 ? 0 : Math.floor(s.milU * 0.93);
      s.reserve = Math.min(Math.round(s.pop * 0.3), s.reserve + Math.round(s.pop * 0.06));
    }
    this.flowFood(notes); this.grainMonth(notes);
  },
  /** Part des besoins d'une ville couverte par les vivres venus d'ailleurs : elle grandit plus vite et plus haut. */
  fedOf(s) { return s.pop > 0 ? clamp((s.foodIn || 0) / (s.pop / 130), 0, 1) : 0; },
  growSite(s, e) {
    if (s.kind === 'pont') return;
    const pop0 = s.pop; s.popCap = false;
    const nat = s.owner ? this.nv(s.owner, 'popGrowth') : 0;
    const fed = this.fedOf(s), popMax = (s.kind === 'ville' ? 1 + 0.15 * fed : 1) * (s.kind === 'ville' ? Math.max(POP_MAX[s.lv.urb], [6400, 3000, 1200, 500][clamp(s.tier, 1, 4) - 1]) : 300 + (this.regle >= 2 ? 350 : 300) * s.lv.res) + this.defrPlace(s) + (s.faub || 0) * 2500 + (s.aqua ? 0.2 * POP_MAX[s.lv.urb] : 0);
    if (s.food < 0) { s.pop = Math.round(s.pop * 0.985); s.content = Math.max(0, s.content - 1.5); s.food = Math.max(s.food, -s.pop / 20); }
    else if (s.pop > popMax) s.popCap = true; // plafond atteint : elle ne grandit plus mais ne se vide pas
    else if (s.content >= 40) { s.pop = Math.round(s.pop * (1 + 0.0027 * (this.regle >= 2 ? 0.45 : 1) * (1 + nat / 100) * (1 + fed) * (s.content > 70 ? 1.5 : 1))); if (s.pop < popMax * 0.5) s.pop += this.regle >= 2 ? Math.max(this.friche(s) ? 0 : 2, Math.round(s.pop * 0.0015)) : Math.max(4, Math.round(s.pop * 0.005)); } // un lieu vidé se repeuple
    { const m = stockMax(s); s.over = Math.max(0, s.food - m); s.food = Math.min(s.food, m); }   // le surplus part sur les routes
    s.popD = s.pop - pop0;
  },
  techDiffusion(s) {
    let best = s.tech;
    for (const e of this.adj[s.index]) {
      const n = this.sites[e.to];
      if (n.kind === 'pont' || !n.owner) continue;
      const same = n.owner === s.owner || (this.partner(s.owner, n.owner));
      if (!same) continue;
      if (e.kind === 'sea' && !(s.lv.port && n.lv.port)) continue;
      if (n.tech > best) best = n.tech;
    }
    return Math.min(6, best - s.tech) * 0.25;
  },
  orderPts(s) {
    let pts = 0;
    for (const u of this.garrisonUnits(s)) pts += (u.men / 500) * 6 * (u.cult !== s.culture ? 1.5 : 1) * (u.cls === 'ship' ? 0 : 1);
    return pts;
  },
  revolt(s, notes) {
    const was = s.owner;
    this.giveSite(s, null, { how: 'set' });
    notes.push({ type: 'revolt', site: s.index, lost: was, text: `${s.name} s’est révolté contre ${this.polityName(was)}` });
    this.dirty = true;
  },
  /** Transferts de nourriture entre lieux voisins d'un même royaume : un lieu en pénurie puise chez ses voisins (jusqu'à 3 routes). */
  flowFood(notes) {
    for (const s of this.sites) {
      if (s.food >= 0 || !s.owner || this.cutBy(s)) continue;
      const seen = new Set([s.index]); let frontier = [s.index];
      for (let d = 0; d < 3 && s.food < 0; d++) {
        const next = [];
        for (const u of frontier) for (const e of this.adj[u]) {
          if (e.kind !== 'land' || seen.has(e.to)) continue;
          seen.add(e.to);
          const n = this.sites[e.to];
          if (n.owner !== s.owner || this.cutBy(n)) continue;
          next.push(e.to);
          const give = Math.min(n.food - Math.max(0, n.pop / 100), -s.food);
          if (give > 0) { n.food -= give; s.food += give; }
        }
        frontier = next;
      }
    }
    // par mer : un port affamé reçoit les surplus des autres ports du royaume, un quart se perd en route
    const P = {}; for (const s of this.sites) if (s.owner && s.lv.port > 0 && !s.siege && !this.cutBy(s)) (P[s.owner] ||= []).push(s);
    for (const L of Object.values(P)) for (const s of L) { if (s.food >= 0) continue; for (const n of L) { const g = Math.min(n.food - Math.max(0, n.pop / 50), -s.food / 0.75); if (n !== s && g > 0) { n.food -= g; s.food += g * 0.75; } if (s.food >= -1e-6) { s.food = Math.max(0, s.food); break; } } }
  },
};
