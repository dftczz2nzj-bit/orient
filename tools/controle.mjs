// Les règles qui doivent toujours être vraies, quel que soit l'état de la partie. Partagé par simulate.mjs et debug.mjs.
export function controle(g, err) {
  const num = (o, path, depth = 0) => {   // aucun NaN / infini / undefined numérique, où que ce soit
    if (typeof o === 'number') { if (!Number.isFinite(o)) err('nombre invalide : ' + path.replace(/\d+/g, '#'), path + ' = ' + o); return; }
    if (!o || typeof o !== 'object' || depth > 7) return;
    for (const k in o) { const v = o[k]; if (typeof v === 'number') { if (!Number.isFinite(v)) err('nombre invalide : ' + (path + '.' + k).replace(/\d+/g, '#'), path + '.' + k + ' = ' + v); } else if (v && typeof v === 'object') num(v, path + '.' + k, depth + 1); }
  };
  const rng = (v, a, b, rule, d) => { if (!(v >= a - 1e-6 && v <= b + 1e-6)) err(rule, `${d} = ${v}`); };
  num(g.saveData(), 'g');
  for (const p of Object.values(g.polities)) {
    rng(p.gold, 0, 1e7, 'or hors bornes', p.id); rng(p.rep, 0, 100, 'réputation hors 0-100', p.id); rng(p.weary, 0, 200, 'lassitude > 200 ou < 0', p.id); rng(p.tax, 0, 2, 'impôt', p.id);
    if (p.granary !== undefined) rng(p.granary, 0, 1e6, 'grenier négatif', p.id);
    for (const k in p.palace || {}) rng(p.palace[k], 1, 3, 'palais : niveau', `${p.id} ${k}`); if (Object.keys(p.palace || {}).length > 6) err('palais : trop de bâtiments', p.id); if (p.alive && p.capital != null && g.sites[p.capital].owner !== p.id) err('capitale hors du royaume', p.id);
    const n = g.countOwned(p.id); if (p.alive && !n) err('royaume vivant sans lieu', p.id); if (!p.alive && n) err('royaume mort avec des lieux', `${p.id} ${n}`);
    if (p.alive && p.nsites !== undefined && p.nsites !== g.sites.filter((s) => s.owner === p.id && s.kind !== 'pont').length && p.nsites !== n) err('compteur nsites faux', `${p.id} ${p.nsites}/${n}`);
  }
  for (const s of g.sites) {
    const d = s.id; rng(s.content, 0, 100, 'contentement hors 0-100', d); rng(s.pop, 0, 2e5, 'population', d); if (!Number.isInteger(s.pop)) err('population non entière', `${d} ${s.pop}`);
    rng(s.tech, 1, 50, 'technologie hors 1-50', d); rng(s.wall, 0, 3, 'muraille', d); for (const k in s.lv) rng(s.lv[k], 0, 5, 'niveau ' + k, d);
    rng(s.reserve, 0, Math.max(60, s.pop * 0.15 + 500), 'réserve anormale (< 0 ou très au-dessus de 15 % de la pop.)', `${d} pop ${s.pop}`); rng(s.vets, 0, 1e5, 'vétérans', d); rng(s.conquered, 0, 24, 'conquis', d);
    if (s.wall && !s.lv.def) err('muraille sans défense', d);
    if (s.owner && !g.polities[s.owner]) err('propriétaire inconnu', `${d} ${s.owner}`);
    if (s.comptoir && s.comptoir === s.owner) err('comptoir chez soi', `${d} ${s.owner}`); if (s.comptoir && !(g.polities[s.comptoir] && g.polities[s.comptoir].alive)) err('comptoir d’un royaume disparu', `${d} ${s.comptoir}`);
    if (s.siege && ![...g.forces.values()].some((f) => f.at === s.index && f.mode === 'siege')) err('siège sans assiégeant', d);
    const slots = Object.entries(s.lv).filter(([k, v]) => v > 0 && k !== 'port').length; if (slots > s.slots) err('plus de bâtiments que d’emplacements', `${d} ${slots}/${s.slots}`);
    for (const id of s.garrison) { const u = g.units.get(id); if (!u) err('garnison : unité inexistante', `${d} ${id}`); else { if (u.site !== s.index) err('garnison : lieu incohérent', id); if (u.owner !== s.owner) err('garnison étrangère', `${d} ${s.owner}/${u.owner}`); } }
    for (const q of s.queue) rng(q.left, 0, 60, 'file : durée', d);
  }
  for (const u of g.units.values()) {
    rng(u.men, 1, u.max, 'effectif hors 1-max', `${u.id} ${u.cls}`); if (u.force && !g.forces.has(u.force)) err('unité : force inexistante', u.id); if (!u.force && u.site == null) err('unité nulle part', u.id); if (u.force && u.site != null) err('unité à deux endroits', u.id);
    if (u.force && g.forces.has(u.force) && !g.forces.get(u.force).units.includes(u.id)) err('unité absente de sa force', u.id);
  }
  for (const u of g.units.values()) if (u.lentBy && !g.pair(u.lentBy, u.owner).hire) err('régiment loué sans contrat', `${u.id} ${u.lentBy}->${u.owner}`);
  for (const v of g.gov.values()) { rng(v.lvl, 1, 10, 'gouverneur : niveau', v.name); for (const k of ['admin', 'build', 'order']) rng(v[k], 0, 10, 'gouverneur : ' + k, v.name); if (v.region != null && v.owner && g.polities[v.owner].gov[v.region]?.gov !== v.id) err('gouverneur : région incohérente', v.name); }
  for (const f of g.forces.values()) {
    rng(f.morale, 0, 100, 'moral hors 0-100', f.id); rng(f.provisions, 0, 1e4, 'provisions négatives', f.id); if (!f.units.length) err('force vide', f.id);
    if (f.at == null && !f.edge) err('force nulle part', f.id); if (!g.polities[f.owner] || !g.polities[f.owner].alive) err('force d’un royaume disparu', `${f.id} ${f.owner}`);
    if (f.general) { const x = g.gen.get(f.general); if (!x) err('général inexistant', f.id); else { if (x.force !== f.id) err('général : force incohérente', `${x.name}`); if (x.owner !== f.owner) err('général d’un autre royaume', `${x.name} ${x.owner}/${f.owner}`); } }
    for (const id of f.units) { const u = g.units.get(id); if (!u) err('force : unité inexistante', id); else if (u.owner !== f.owner) err('force : unité étrangère', id); }
    if (g.isFleet(f) && f.at != null && !g.sites[f.at].coastal && g.sites[f.at].kind !== 'mer') err('flotte à l’intérieur des terres', `${f.name} à ${g.sites[f.at].name}`);
    if (!g.isFleet(f) && f.at != null && g.sites[f.at].kind === 'mer') err('armée de terre en pleine mer', `${f.name} à ${g.sites[f.at].name}`);
  }
  for (const x of g.gen.values()) { for (const k of ['tact', 'siege', 'march', 'cha']) rng(x[k], 0, 10, 'général : ' + k, x.name); rng(x.lvl, 1, 10, 'général : niveau', x.name); if (x.force && !g.forces.has(x.force)) err('général affecté à une force dissoute', x.name); if (x.status === 'hired' && !x.owner) err('général engagé sans maître', x.name); if (x.status === 'hired' && x.owner && g.polities[x.owner] && !g.polities[x.owner].alive) err('général au service d’un royaume disparu', x.name); }
  for (const v of g.gov.values()) if (v.status === 'hired' && v.owner && g.polities[v.owner] && !g.polities[v.owner].alive) err('gouverneur au service d’un royaume disparu', v.name);
  for (const v of Object.values(g.voies)) { rng(v.pros, 0, 100, 'grande route : prospérité', v.nom); if (v.et.length < 2) err('grande route sans étapes', v.nom); const N = g.sites.length; if (v.path[0] % N !== v.et[0] || v.path[v.path.length - 1] % N !== v.et[v.et.length - 1]) err('grande route : bouts incohérents', v.nom); if (new Set(v.et).size !== v.et.length) err('grande route : étape en double', v.nom); for (const i of v.et) if (!v.path.some((u) => u % N === i)) err('grande route : étape hors du trajet', v.nom); for (const i in v.eq) { rng(v.eq[i].l, 0, 2, 'équipement', v.nom); } }
  for (const f of g.forces.values()) if (f.auto && ['voie', 'escorte'].includes(f.auto.k) && !g.voies[f.auto.to]) err('garde d’une route disparue', f.name);
  for (const p of Object.values(g.polities)) for (const r of p.routes || []) { rng(r.v ?? 0, 0, 1000, 'route : valeur', `${p.id} ${r.a}-${r.b}`); if (r.path[0] !== r.a || r.path[r.path.length - 1] % g.sites.length !== r.b) err('route : trajet incohérent', `${p.id} ${r.a}-${r.b}`); if (r.v > 0 && g.atWar(p.id, g.sites[r.b].owner)) err('commerce avec un ennemi', p.id); }
  { const seen = new Set(); for (const x of g.gen.values()) {
    for (const k of ['tact', 'siege', 'march', 'cha', 'sea', 'admin', 'build', 'order', 'dip', 'intr']) rng(x[k], 0, 10, 'aptitude ' + k, x.name); rng(x.loy, 0, 100, 'loyauté', x.name); rng(x.lvl, 1, 10, 'niveau', x.name); if (!g.facGifts || !x.fam || !x.fam.includes('_')) err('sans faction', x.id);
    const posts = (x.force ? 1 : 0) + (x.region != null ? 1 : 0) + (x.at ? 1 : 0); if (posts > 1) err('deux postes à la fois', x.id); if (posts && !x.owner) err('en poste sans maître', x.id); if (x.owner && x.status !== 'hired') err('statut incohérent', `${x.id} ${x.status}`);
    if (x.at) { const k = x.owner + '|' + x.at; if (seen.has(k)) err('deux ambassadeurs au même poste', k); seen.add(k); if (!g.hasEmb(x.owner, x.at)) err('ambassadeur sans ambassade', k); } if (x.job && (!x.at || x.job.left < 1)) err('mission incohérente', x.id); } for (const p of g.alive()) for (const r in p.gov) if (p.gov[r].gov && g.gen.get(p.gov[r].gov)?.region !== +r) err('région : gouverneur incohérent', p.id + r); for (const f of g.forces.values()) if (f.general && g.gen.get(f.general)?.force !== f.id) err('force : chef incohérent', f.id); }
  for (const p of g.pairs.values()) {
    const d = `${p.a}/${p.b}`, dead = !(g.polities[p.a] && g.polities[p.a].alive && g.polities[p.b] && g.polities[p.b].alive); rng(p.rel, -100, 100, 'relation hors ±100', d); rng(p.truce, 0, 60, 'trêve', d);
    if (dead) { if (p.war) err('guerre avec un royaume disparu', d); if (p.alliance || p.lord) err('traité avec un royaume disparu', d); continue; }
    if (p.war && p.emb) err('ambassade entre ennemis', d); for (const k in p.emb || {}) { rng(p.emb[k].up, 0.5, 20, 'ambassade : entretien', d); if ((p.emb[k].cut || 0) > 3) err('ambassade sans accès', d); }
    if (p.war && p.hire) err('régiments loués entre ennemis', d);
    if (p.war && (p.chauth || p.secret || (p.diwani || []).length)) err('tribut entre ennemis', d);
    if (p.war && p.alliance) err('alliés en guerre', d); if (p.war && p.lord) err('suzerain et vassal en guerre', d); if (p.war && p.coop) err('coopération entre ennemis', d); if (p.war && p.truce > 0) err('guerre pendant une trêve', d);
  }
}
