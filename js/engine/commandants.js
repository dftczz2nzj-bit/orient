// Commandants de citadelle : une personne de la cour tient la place et règle la vie de la garnison.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const PREP_MAX = 0.5;
export const VIES = {
  drill: { name: 'Entraînement', talent: 'war', text: 'les troupes montent en grade, mois après mois' },
  def: { name: 'Défense', talent: 'war', text: 'un bonus défensif se construit peu à peu (jusqu’à +50 %)' },
  work: { name: 'Travail', talent: 'gov', text: 'la garnison coûte moins cher et le lieu produit davantage' },
};

export const commandants = {
  cdtOf(s) { const x = s.cdt && this.gen.get(s.cdt); return x && x.owner === s.owner && x.cdtAt === s.index ? x : null; },
  cdtTalent(s, vie = s.vie) { const x = this.cdtOf(s); return x ? this.talent(x, VIES[vie || 'drill'].talent) : 0; },
  /** Ce que vaut la vie de garnison, par mois ou en permanence. */
  cdtEffect(s, vie = s.vie || 'drill') {
    const t = this.cdtTalent(s, vie);
    return vie === 'drill' ? { xp: 0.08 + 0.015 * t } : vie === 'def' ? { prep: 0.012 + 0.002 * t } : { up: 0.2 + 0.02 * t, prod: 0.1 + 0.02 * t };
  },
  workUp(s) { return s.vie === 'work' && this.cdtOf(s) ? this.cdtEffect(s).up : 0; },
  workProd(s) { return s.vie === 'work' && this.cdtOf(s) ? this.cdtEffect(s).prod : 0; },
  setCommander(i, id, pid = this.player) {
    const s = this.sites[i], x = id ? this.gen.get(id) : null; if (!s || s.owner !== pid || (id && s.rang !== 'cit')) return false;
    if (x && x.id === s.cdt) return true;
    if (id && (!x || x.owner !== pid || !this.isIdle(x))) return false;
    const old = this.cdtOf(s); if (old) this.vacate(old, 1);
    s.cdt = x ? x.id : null; if (x) { x.cdtAt = i; x.since = this.t; s.vie ||= 'drill'; }
    this.recompute(); this.emit(false); return true;
  },
  setVie(i, vie, pid = this.player) { const s = this.sites[i]; if (!s || s.owner !== pid || !VIES[vie]) return false; s.vie = vie; this.recompute(); this.emit(false); return true; },
  /** Tout ce qu'il faut savoir d'une citadelle, pour l'écran de gestion. */
  citadels(pid = this.player) {
    return this.sites.filter((s) => s.owner === pid && s.rang === 'cit').map((s) => {
      const us = this.garrisonUnits(s), land = us.filter((u) => u.cls !== 'ship'), grades = [0, 0, 0, 0], arms = {}; let men = 0, xp = 0, up = 0;
      for (const u of land) { men += u.men; xp += this.xpOf(u) * u.men; grades[u.vet || 0]++; arms[u.cls] = (arms[u.cls] || 0) + u.men; }
      for (const u of us) up += this.unitUpkeep(u);
      return { s, men, want: this.wanted(s), way: this.menTo(s), levy: this.levying(s).men, units: land.length, ships: us.length - land.length, arms, grades, xp: men ? xp / men : 0, up, def: this.fortBonus(s), cdt: this.cdtOf(s), vie: s.vie || 'drill' };
    }).sort((a, b) => b.want - a.want || a.s.name.localeCompare(b.s.name));
  },
  setAllVie(vie, pid = this.player) { if (!VIES[vie]) return 0; const L = this.sites.filter((s) => s.owner === pid && s.rang === 'cit'); for (const s of L) s.vie = vie; this.recompute(); this.emit(false); return L.length; },
  /** Les meilleures personnes libres dans chaque citadelle sans commandant. */
  fillCommanders(pid = this.player) {
    let n = 0;
    for (const s of this.sites.filter((s) => s.owner === pid && s.rang === 'cit' && !this.cdtOf(s)).sort((a, b) => this.menAt(b) - this.menAt(a))) {
      const x = this.idleOf(pid, VIES[s.vie || 'drill'].talent)[0]; if (!x) break; if (this.setCommander(s.index, x.id, pid)) n++;
    }
    return n;
  },
  commanderMonth(notes) {
    for (const s of this.sites) {
      if (!s.cdt && !s.prep) continue;
      let x = this.cdtOf(s);
      if (x && (s.rang !== 'cit' || s.owner !== x.owner)) { this.vacate(x, 1); x = null; }
      if (!x) s.cdt = null;
      // les ouvrages tenus prêts se dégradent quand plus personne ne les entretient
      if (x && s.vie === 'def' && !s.siege) s.prep = Math.min(PREP_MAX, (s.prep || 0) + this.cdtEffect(s).prep);
      else if (!s.siege) s.prep = clamp((s.prep || 0) - 0.01, 0, PREP_MAX);
      if (x && s.vie === 'drill' && !s.siege) {
        const xp = this.cdtEffect(s).xp; let up = 0;
        for (const u of this.garrisonUnits(s)) { if (u.cls === 'ship') continue; const v = u.vet || 0; this.addXp(u, xp); if ((u.vet || 0) > v) up++; }
        if (up && s.owner === this.player) notes.push({ type: 'recruit', site: s.index, text: `${s.name} : ${up} unité${up > 1 ? 's montent' : ' monte'} en grade sous ${x.name}` });
      }
    }
  },
};
