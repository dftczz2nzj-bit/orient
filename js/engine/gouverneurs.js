// Nommer un gouverneur en connaissance de cause : l'effet est calculé avec les règles du jeu, en l'essayant puis en remettant tout en place.
export const gouverneurs = {
  /** Or et vivres par mois, contentement moyen et remise sur les chantiers d'une province, avec `vid` à sa tête (null : personne). */
  govEffect(pid, region, vid) {
    const p = this.polities[pid], had = region in p.gov, cfg = this.regionCfg(pid, region), old = cfg.gov;
    const S = this.sites.filter((s) => s.owner === pid && s.region === region && s.kind !== 'pont');
    cfg.gov = vid;
    const gold = S.reduce((a, s) => a + this.siteNet(s), 0), pop = S.reduce((a, s) => a + s.pop, 0) || 1, content = S.reduce((a, s) => a + this.moodAim(s) * s.pop, 0) / pop, build = 2 * this.govBonus(pid, region, 'build'), food = S.reduce((a, s) => a + this.siteEco(s).food, 0);
    cfg.gov = old; if (!had) delete p.gov[region];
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
};
