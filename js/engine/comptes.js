// Le petit bilan de fin de tour : ce que le bandeau annonçait, ce qui a changé en route, ce qui est entré au trésor.
/** Les postes du solde mensuel, tels qu'ils composent le chiffre du bandeau. */
const postes = (p, sub) => ({ income: p.income || 0, trade: p.trade || 0, tribut: (p.dipIn || 0) - (p.dipOut || 0), entretien: -(p.upkeep || 0), courC: -(p.court || 0), achats: -(p.impC || 0) - (p.embC || 0), dette: -(p.debtC || 0), metro: sub - (p.metroC || 0) });
export const POSTES = { income: 'Impôts et exploitations', trade: 'Commerce', tribut: 'Tributs et péages', entretien: 'Armées, ouvrages, administration', courC: 'Budgets de la cour', achats: 'Achats et ambassades', dette: 'Emprunts', metro: 'Métropole' };
export const HORS = { guerre: 'Guerre : butin, pillages, captifs', gouv: 'Gouverneurs', chantiers: 'Grands chantiers et projets', cour: 'Cour et peuples', marchands: 'Routes marchandes ouvertes, confréries', expe: 'Expéditions', diplo: 'Diplomatie', divers: 'Événements', paie: 'Dépenses impayées, trésor vide' };
const tot = (o) => Object.values(o).reduce((a, b) => a + b, 0);

export const comptes = {
  bilanOuvre() {
    const g = this, p = this.polities[this.player], A = postes(p, this.metroSub(this.player)), H = {}, deb = p.gold; let der = deb, R = null, sub = 0;
    return {
      note(k) { const d = p.gold - der; der = p.gold; if (d) H[k] = (H[k] || 0) + d; if (k === 'metro') { sub = H.metro || 0; delete H.metro; } },
      paie() { R = postes(p, sub); this._r = tot(R) - sub; },
      fin() {
        R ||= { ...A }; H.paie = (H.paie || 0) - (this._r || 0); const L = [];
        for (const k in R) { const d = R[k] - A[k]; if (Math.abs(d) >= 0.5) L.push([POSTES[k], Math.round(d)]); }
        for (const k in H) if (Math.abs(H[k]) >= 0.5) L.push([HORS[k], Math.round(H[k]), 1]);
        return { prevu: Math.round(tot(A)), reel: Math.round(p.gold - deb), suite: Math.round((p.net || 0) + g.metroSub(g.player)), L: L.sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])) };
      },
    };
  },
};
