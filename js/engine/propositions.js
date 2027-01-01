// Les projets que vos ingénieurs ont proposés restent dans la partie : on en lance un, puis un autre, aujourd'hui ou dans un an, sans refaire l'étude.
const GARDE = 6;   // études gardées : une par arme et par point de départ

export const propositions = {
  /** Range une étude. cle : ce qui la distingue (arme et départ, ou 'des' pour les autres grands projets). */
  garderPropositions(cle, L) {
    const P = (this.propos ||= {}); delete P[cle]; P[cle] = { t: this.t, L: L.map(({ M, B, traits, id, ...p }) => ({ ...p, tr: p.tr.map(({ cum, g, ...t }) => t), L: p.L.map(({ eaux, ...w }) => w) })) };
    const K = Object.keys(P); for (const k of K.slice(0, Math.max(0, K.length - GARDE))) delete P[k]; this._ppr = null; return this.propositionsDe(cle);
  },
  /** L'étude rangée, remise à jour : sans les projets déjà adoptés ni les ouvrages achevés entre-temps, au prix d'aujourd'hui. null si rien n'a été étudié. */
  propositionsDe(cle) {
    const E = this.propos?.[cle]; if (!E) return null; const pris = new Set((this.projets_ || []).map((p) => p.nom)), sc = `${cle}|${E.t}|${this.t}|${this._ov}|${(this.projets_ || []).map((p) => `${p.id}${p.tr.map((t) => (t.on ? 1 : 0)).join('')}`).join()}`; if (this._ppr?.sc === sc) return this._ppr.L;
    const L = []; for (const p of E.L) {
      if (pris.has(p.nom)) continue; let X; try { X = this.etatProjet({ ...p, owner: this.player }); } catch { continue; }   // une étude devenue illisible ne bloque pas les autres
      const W = p.L.filter((_, i) => X.E[i].e !== 'fait'); if (!W.length || X.reste < 1) continue; const garde = p.tr.map((_, k) => W.some((w) => w.tr === k)), num = []; let n = 0; garde.forEach((v, k) => { num[k] = v ? n++ : -1; });
      const cours = X.cours; L.push({ ...p, tr: p.tr.filter((_, k) => garde[k]).map((t) => ({ ...t })), L: W.map((w) => ({ ...w, tr: num[w.tr] })), cost: X.reste, ...(cours ? { deja: cours } : {}) });
    }
    this._ppr = { sc, L }; return L;
  },
  propositionsDate(cle) { return this.propos?.[cle]?.t ?? null; },
};
