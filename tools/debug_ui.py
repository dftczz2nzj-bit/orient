#!/usr/bin/env python3
"""Ouvre dans la vraie page (format iPhone) les parties préparées par « node tools/debug.mjs export », visite tous les panneaux et presse chaque bouton.
Usage : python3 tools/debug_ui.py <dossier des états> <adresse du jeu> [filtre]   (playwright requis)"""
import sys, json, glob, collections, time, re
from playwright.sync_api import sync_playwright
D, URL, F = sys.argv[1], sys.argv[2], (sys.argv[3] if len(sys.argv) > 3 else '')
JS = r"""async ([E, SKIP, N]) => {
  const u = window.__jeu.ui, g = window.__jeu.game, T = new Set(), seen = {}, hit = {}, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), $ = (i) => document.getElementById(i);
  u.renderer.requestDraw = () => {}; u.renderer.draw = () => {}; const load = () => { g.loadData(JSON.parse(E.d)); delete g.pendingNotes; g.busy = false; g.over = null; $('modal').hidden = true; g.recompute(); }; load();
  const me = g.player, strs = (E.args || []).flat(9), look = (w) => { const s = $('sheet'), m = (s.innerText + ' ' + $('toast').innerText).match(/.{0,40}(undefined|NaN|\[object|Infinity|\bnull\b).{0,30}/); if (m) T.add(w + ' : ' + m[0].replace(/\n/g, ' '));
    for (const e of s.querySelectorAll('button,.row,h3,h4,p')) { const r = e.getBoundingClientRect(); if (r.width && (r.right > 393 || r.left < -3)) { let z = e, sc = false; while ((z = z.parentElement) && z !== s) if (/auto|scroll/.test(getComputedStyle(z).overflowX)) sc = true; if (!sc) T.add('déborde · ' + w + ' · ' + (e.dataset.act || e.className || e.tagName)); } }
    for (const e of s.querySelectorAll('[data-act]')) if (e.offsetParent) seen[e.dataset.act] = (seen[e.dataset.act] || 0) + 1; };
  const V = [];   // toutes les vues à visiter
  for (const v of ['armees', 'alertes', 'diplo']) V.push([v, () => { u.diploTarget = null; u.selForce = null; g.selected = null; u.open(v); }]);
  load(); u.open('royaume'); const tabs = [...new Set([...document.querySelectorAll('[data-act=tab]')].map((e) => Object.values({ ...e.dataset }).find((x) => x !== 'tab')))]; for (const t of new Set([...tabs, 'gens', 'palais', 'commerce'])) V.push(['royaume/' + t, () => { g.selected = null; u.tab = t; u.open('royaume'); }]);
  const Q = [...new Set([...strs.filter((x) => typeof x === 'string' && g.polities[x]), ...g.alive().map((p) => p.id).filter((q) => q !== me && g.hasEmb(me, q)).slice(0, 4), ...g.alive().map((p) => p.id).filter((q) => q !== me && g.atWar(me, q)).slice(0, 2), ...g.alive().map((p) => p.id).filter((q) => q !== me).slice(0, 2)])].filter((q) => q !== me); for (const q of Q) V.push(['diplo ' + q, () => { g.selected = null; u.diploTarget = q; u.open('diplo'); }]);
  const S = [...new Set([...strs.filter((x) => typeof x === 'number' && g.sites[x]), ...g.sites.filter((s) => s.owner === me).slice(0, 5).map((s) => s.index), ...g.sites.filter((s) => s.owner && s.owner !== me && g.isKnown(s.index)).slice(0, 2).map((s) => s.index)])]; for (const i of S) { V.push(['lieu ' + g.sites[i].name, () => { u.goSite(i); }]); for (let k = 0; k < 5; k++) V.push(['lieu ' + g.sites[i].name + '/' + k, () => { u.goSite(i); const b = document.querySelectorAll('[data-act=cityTab]')[k]; if (b) b.click(); }]); }
  const FO = [...g.forces.values()].filter((f) => f.owner === me).slice(-4).map((f) => f.id); for (const f of FO) V.push(['armée', () => { g.selected = null; u.selForce = f; u.open('force'); }]);
  if (FO.length) V.push(['envoyer ici', () => { u.selForce = FO[0]; u.goSite(S[0]); }]);
  const PE = [...new Set([...strs.filter((x) => typeof x === 'string' && g.gen.has(x)), ...g.courtOf(me).slice(0, 3).map((x) => x.id), ...g.guestsOf(me).slice(0, 2).map((x) => x.id)])]; for (const p of PE) V.push(['personne', () => { g.selected = null; u.open('person', { pId: p }); }]);
  const cap = g.capitalOf(me), paire = strs.length === 2 && strs.every((x) => typeof x === 'number') ? strs : null; for (const pts of [[], cap != null ? [cap] : null, paire, cap != null ? [cap, g.sites.find((s) => s.kind === 'ville' && s.lv.urb >= 2 && s.owner && s.owner !== me).index] : null]) if (pts) V.push(['route ' + pts.length, () => { g.selected = null; u.voieN = null; u.voieNLibre = false; u.voiePts = [...pts]; u.open('voie'); }]);
  for (const [n, f] of V) { window.__la = 'ouvrir ' + n; f(); await sleep(1); look(n);
    const todo = [...new Set([...document.querySelectorAll('#sheet [data-act]')].filter((e) => e.offsetParent && !e.disabled).map((e) => e.dataset.act))].filter((a) => !SKIP.includes(a) && (N[a] || 0) + (hit[a] || 0) < 4);
    for (const a of todo) { load(); f(); const e = [...document.querySelectorAll(`#sheet [data-act="${a}"]`)].find((x) => x.offsetParent && !x.disabled && !x.dataset.why) || document.querySelector(`#sheet [data-act="${a}"]`); if (!e) continue; hit[a] = (hit[a] || 0) + 1; window.__la = n + ' > ' + a + ' ' + JSON.stringify(e.dataset); const snap = () => $('sheet').innerHTML + $('sheet').className + $('toast').innerText + $('modal').innerHTML + u.view + u.moveMode + JSON.stringify([g.polities[me], [...u.multi || g.multi], u.cam && [u.cam.x, u.cam.y, u.cam.scale]]); $('toast').innerText = ''; const s0 = snap(); e.click(); await sleep(4); if (snap() === s0 && !e.classList.contains('on')) T.add('bouton sans effet visible : ' + a); look(n + ' > ' + a); $('modal').hidden = true; }
    if (todo.length) load(); }
  window.__la = 'fin du tour'; load(); u.closeSheet(); $('endTurn').click(); for (let i = 0; i < 120 && (g.busy || i < 3); i++) { await sleep(60); const m = $('modal'); if (!m.hidden) (m.querySelector('.primary') || m.querySelector('button'))?.click(); } if (g.busy) T.add('fin du tour bloquée'); $('modal').hidden = true;
  return [[...T], seen, hit]; }"""
SKIP = ['refresh', 'begin', 'continueSave', 'pickEra', 'newGame', 'voiePick', 'moveMode', 'centerForce']
er, tx, seen, hit = (collections.Counter() for _ in range(4)); ou = {}
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=swiftshader']); cur = [None]; n = 0; t0 = time.time()
    for f in sorted(glob.glob(D + '/*.json')):
        E = json.load(open(f))
        if F and not re.search(F, E['n']): continue
        if cur[0] is None or n % 40 == 0:
            c = b.new_context(viewport={'width': 390, 'height': 664}); c.add_init_script("localStorage.setItem('inde2_dev','1')"); pg = c.new_page(); cur[0] = pg; nom = ['']
            pg.on('dialog', lambda d: d.accept('Test')); pg.on('pageerror', lambda e: (er.update([(e.stack or str(e))[:300]]), ou.setdefault((e.stack or str(e))[:300], nom[0] + ' · ' + str(pg_la(pg)))))
            pg_la = lambda q: ''
            pg.goto(URL); pg.wait_for_selector('[data-act=pickEra]', timeout=60000); pg.wait_for_timeout(500); pg.evaluate("()=>document.querySelector('[data-act=pickEra]').click()"); pg.wait_for_timeout(400); pg.evaluate("()=>document.querySelector('[data-act=begin]').click()"); pg.wait_for_timeout(1500)
        n += 1; nom[0] = E['n']
        try: T, s, h = pg.evaluate(JS, [{'args': E['args'], 'd': json.dumps(E['d'])}, SKIP, dict(hit)])
        except Exception as e: k = 'ARRÊT ' + str(e)[:400]; er.update([k]); ou.setdefault(k, E['n'] + ' · ' + str(pg.evaluate('window.__la'))[:160]); continue
        for t in T: tx[t] += 1; ou.setdefault(t, E['n'])
        seen.update(s); hit.update(h)
    print(f'{n} situations, {sum(hit.values())} boutons pressés, {len(hit)} sortes ({time.time()-t0:.0f} s)')
    for k, v in (er + tx).most_common(40): print(f'✗ ×{v} {k}\n   où : {ou.get(k)}')
    print('sortes pressées :', ' '.join(sorted(hit)))
