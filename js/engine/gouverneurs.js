// Nommer un gouverneur en connaissance de cause : l'effet est calculé avec les règles du jeu, en l'essayant puis en remettant tout en place.
import { affecter } from './affecter.js';
import { REST } from './court.js';
import { facCult } from '../data/factions.js';
import { clamp } from './util.js';

export const gouverneurs = {
  /** Or et vivres par mois, contentement moyen et remise sur les chantiers d'une province, avec `vid` à sa tête (null : personne). */
  govEffect(pid, region, vid) {
    const p = this.polities[pid], had = region in p.gov, cfg = this.regionCfg(pid, region), old = cfg.gov;
    const S = this.sites.filter((s) => s.owner === pid && s.region === region && s.kind !== 'pont');
    const Q = S.filter((s) => s.qs).map((s) => [s, s.qm, s.qs.map((q) => q.m)]); cfg.gov = vid; for (const [s] of Q) this.moods(s);   // l'humeur des quartiers dépend de la culture du gouverneur
    const gold = S.reduce((a, s) => a + this.siteNet(s), 0), pop = S.reduce((a, s) => a + s.pop, 0) || 1, content = S.reduce((a, s) => a + this.moodAim(s) * s.pop, 0) / pop, build = 2 * this.govBonus(pid, region, 'build'), food = S.reduce((a, s) => a + this.siteEco(s).food, 0);
    cfg.gov = old; for (const [s, qm, M] of Q) { s.qm = qm; s.qs.forEach((q, i) => { q.m = M[i]; }); } if (!had) delete p.gov[region];
    return { gold, content, build, food };
  },
  /** Vivres en plus par mois si le gouverneur en place passe à la priorité « Nourriture ». */
  govFoodGain(pid, region) { const cfg = this.regionCfg(pid, region), old = cfg.prio, now = this.govEffect(pid, region, cfg.gov).food; cfg.prio = 'food'; const next = this.govEffect(pid, region, cfg.gov).food; cfg.prio = old; return next - now; },
  /** Ce que change la nomination de `vid` par rapport à la situation actuelle. */
  govGain(pid, region, vid, now = this.govEffect(pid, region, this.polities[pid].gov[region]?.gov || null)) { const e = this.govEffect(pid, region, vid); return { gold: e.gold - now.gold, content: e.content - now.content, build: e.build - now.build, food: e.food - now.food, score: (e.gold - now.gold) + 4 * (e.content - now.content) + (e.build - now.build) + (e.food - now.food) }; },
  /** Les provinces du royaume, celles sans gouverneur d'abord, les plus peuplées en tête. */
  govProvinces(pid = this.player) {
    const R = {}; for (const s of this.sites) if (s.owner === pid && s.kind !== 'pont') { const e = (R[s.region] ||= { r: s.region, n: 0, pop: 0, rev: 0 }); e.n++; e.pop += s.pop; e.rev += Math.max(0, s.gold); }
    return Object.values(R).map((e) => ({ ...e, gov: this.polities[pid].gov[e.r]?.gov || null })).sort((a, b) => !!a.gov - !!b.gov || b.pop - a.pop);
  },

  // ---------- accorder les postes aux peuples ----------
  /** La meilleure répartition des gouverneurs en place et des gens libres, pour le contentement d'abord.
      Rend { mouv: [{ r, x, old, dc, or }], avant, apres, or, engager: [{ r, x, dc, cost }] } ; rien n'est changé. */
  planGouverneurs(pid = this.player) {
    const P = this.govProvinces(pid), tot = P.reduce((a, e) => a + e.pop, 0) || 1, X = this.courtOf(pid).filter((x) => x.region != null || (this.isIdle(x) && !x.stu && !x.stg)), cle = (x) => `${this.cultOfPerson(x)}|${x.fam}|${x.admin}|${x.order}|${x.build}|${x.cha}`;
    const E = P.map((e) => { const C = new Map(), eff = (x) => { const k = x ? cle(x) : ''; if (!C.has(k)) C.set(k, this.govEffect(pid, e.r, x ? x.id : null)); return C.get(k); }, now = eff(e.gov ? this.gen.get(e.gov) : null), vide = eff(null), w = e.pop / tot * (1 + clamp((60 - this.contentDe(pid, e.r)) / 25, 0, 2)) * 1000; return { e, eff, now, vide, w }; });
    const val = (p, x) => { const f = p.eff(x); return p.w * (f.content - p.vide.content) + 0.35 * (f.gold - p.vide.gold) + 0.2 * (f.food - p.vide.food) + this.talent(x, 'gov') * 0.5 + (p.e.gov === x.id ? 0.4 * p.w : 0); };   // à gain presque égal, personne ne bouge
    const A = affecter(E.map((p) => X.map((x) => val(p, x)))), mouv = []; let c0 = 0, c1 = 0, or = 0;
    E.forEach((p, i) => { const x = A[i] == null ? null : X[A[i]], f = p.eff(x), q = p.e.pop / tot; c0 += p.now.content * q; c1 += f.content * q; or += f.gold - p.now.gold; if ((x?.id || null) !== p.e.gov) mouv.push({ r: p.e.r, x: x?.id || null, old: p.e.gov, dc: f.content - p.now.content, or: f.gold - p.now.gold }); });
    // là où personne n'est du pays, qui engager ?
    const libres = [...this.gen.values()].filter((x) => x.status === 'free' && !this.isCrown(x, pid) && this.talent(x, 'gov') >= 2), pris = new Set(), engager = [];
    for (const [i, p] of [...E.entries()].sort((a, b) => b[1].w - a[1].w)) { const c = p.eff(A[i] == null ? null : X[A[i]]).content; let b = null; const ici = new Set(this.sites.filter((s) => s.owner === pid && s.region === p.e.r).flatMap((s) => [s.culture, ...(s.qs || []).filter((q) => q.n >= 0.1).map((q) => q.c)]).map(facCult)); for (const x of libres) { if (pris.has(x.id) || !ici.has(this.cultOfPerson(x))) continue; const dc = p.eff(x).content - c; if (dc >= 2 && (!b || dc > b.dc + 0.3 || (dc > b.dc - 0.3 && this.hireCost(x, pid) < b.cost))) b = { r: p.e.r, x: x.id, dc, cost: this.hireCost(x, pid) }; } if (b) { pris.add(b.x); engager.push(b); } if (engager.length >= 5) break; }
    return { mouv, avant: c0, apres: c1, or, engager };
  },
  contentDe(pid, region) { let p = 0, c = 0; for (const s of this.sites) if (s.owner === pid && s.region === region && s.kind !== 'pont') { p += s.pop; c += s.content * s.pop; } return p ? c / p : 60; },
  /** Un général du peuple de ses soldats : { mouv: [{ f, x, old, dm }], avant, apres } ; dm : moral gagné chaque mois. */
  planGeneraux(pid = this.player, sauf = new Set()) {
    const F = [...this.forces.values()].filter((f) => f.owner === pid && f.at != null && !this.isFleet(f) && !this.isRenfort(f)), ids = new Set(F.map((f) => f.id)), X = this.courtOf(pid).filter((x) => !sauf.has(x.id) && (x.force ? ids.has(x.force) : this.isIdle(x) && !x.stu && !x.stg && this.talent(x, 'war') >= 2)), M = F.reduce((a, f) => a + this.forceMen(f), 0) || 1;
    const hum = (f, x) => { const old = f.general; f.general = x ? x.id : null; const v = clamp(5 * this.troopMood(f), -4, 2); f.general = old; return v; }, A = affecter(F.map((f) => { const w = this.forceMen(f) / M * 100; return X.map((x) => w * (10 + hum(f, x) * 1.5 + this.talent(x, 'war') * 0.6 + (f.general === x.id ? 0.5 : 0))); })), mouv = []; let a0 = 0, a1 = 0;
    F.forEach((f, i) => { const x = A[i] == null ? null : X[A[i]], q = this.forceMen(f) / M, h0 = hum(f, f.general ? this.gen.get(f.general) : null), h1 = hum(f, x); a0 += h0 * q; a1 += h1 * q; if ((x?.id || null) !== (f.general || null)) mouv.push({ f: f.id, x: x?.id || null, old: f.general || null, dm: h1 - h0 }); });
    return { mouv, avant: a0, apres: a1 };
  },
  /** Applique les deux plans : chacun va droit à son nouveau poste ; qui n'en a plus rentre à la cour. */
  accorderPostes(quoi = 'tout', pid = this.player) {
    const G = quoi === 'gen' ? null : this.planGouverneurs(pid), W = quoi === 'gov' ? null : this.planGeneraux(pid, new Set((G?.mouv || []).map((m) => m.x).filter(Boolean)));
    return this.bulk(() => {
      for (const [L, pose] of [[G?.mouv || [], (m, x) => { const c = this.regionCfg(pid, m.r); c.gov = x.id; x.region = m.r; if (!c.pct && pid === this.player) c.pct = 20; }], [W?.mouv || [], (m, x) => { this.forces.get(m.f).general = x.id; x.force = m.f; }]]) {
        const va = new Set(L.map((m) => m.x)); for (const m of L) if (m.old) { const o = this.gen.get(m.old); if (o) this.vacate(o, va.has(o.id) ? 0 : REST); } for (const m of L) if (m.x) { const x = this.gen.get(m.x); pose(m, x); x.since = this.t; }
      } this.recompute(); return { gov: G?.mouv.length || 0, gen: W?.mouv.length || 0 };
    });
  },
};
