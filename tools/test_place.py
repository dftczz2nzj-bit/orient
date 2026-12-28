"""Vérifie dans un vrai navigateur qu'après chaque action l'élément touché ne bouge pas et que les volets restent ouverts. Lancer d'abord : python3 -m http.server 8790"""
from playwright.sync_api import sync_playwright
from collections import Counter
SKIP = "openPerson goBat routeMap goSite openForce openProv tab cityTab view close back backGens provBack voieOpen voieBack voieNew voieFrom voieMap voiePick voieDiplo moveMode centerForce goCap palTab courTab multiMode massProv massOpen selAll siteStep moveCap disembark merge garrison agFire dismiss declare alert endTurn voieNom diploOne openDiplo fluxPick splitForce xfer xferTo xferAll xferClose xferOk govSet govHire govBest embark scorch closeEmb demob provMap cibleMap paixMap rallyMap autoGo autoEdit".split()
P = [("royaume", t) for t in "apercu regions lieux libres chantiers commerce monde voies confreries vivres mer tresor eco".split()] + [("cour", t) for t in "gens factions savoir peuples palais".split()] + [("site", t) for t in ("ville", "bat", "com", "arm")] + [("person", ""), ("force", ""), ("armees", ""), ("diplo", "x"), ("prov", "")]
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=swiftshader']); pg = b.new_context(viewport={'width': 390, 'height': 664}, device_scale_factor=1).new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append((e.stack or str(e))[:300])); pg.on('dialog', lambda d: d.accept('Essai')); pg.goto('http://localhost:8790/index.html'); pg.wait_for_selector('[data-act=pickEra]', timeout=60000)
    pg.evaluate("async()=>{const {game:g,renderer:R}=window.__jeu;g.start(3,'mu',9);document.getElementById('modal').hidden=true;R.draw=()=>{};R.requestDraw=()=>{};for(let i=0;i<6;i++)await g.endTurn(()=>'def');document.getElementById('modal').hidden=true;window.__dev=true;const p=g.polities.mu;p.gold=1e6;p.palace={academie:2,gouverneurs:2,cabinet:2};g.recompute();for(let i=0;i<4;i++)g.mkPerson('mu','v',i%2,'mu');g.hireAgent(g.agentPool()[0].id);g.tradeIdeas('mu',4).forEach(x=>g.openRoute(x,'mu'))}")
    bad = []; n = Counter(); kinds = Counter()
    for view, tab in P:
        ok = pg.evaluate("""([v,t])=>{const {game:g,ui:u}=window.__jeu;u.closeSheet();if(v==='site'){u.goSite(g.sites.find(s=>s.name==='Lahore').index);u.cityTab=t;u.renderSheet()}
          else if(v==='person'){u.pId=g.idleOf('mu')[0].id;u.open('person')}else if(v==='force'){u.selForce=[...g.forces.values()].find(f=>f.owner==='mu'&&f.at!=null).id;u.open('force')}
          else if(v==='diplo'){u.diploTarget=g.embList('mu')[0].q;u.open('diplo')}else if(v==='prov'){u.provCur=g.provStats().sort((a,b)=>b.pop-a.pop)[0].r;u.open('prov')}else{u.tab=t;u.open(v)}
          document.querySelectorAll('#sheetBody details').forEach(d=>d.open=true);return true}""", [view, tab])
        pg.wait_for_timeout(400); tot = pg.evaluate("(S)=>[...document.querySelectorAll('#sheetBody [data-act]')].filter(e=>!S.includes(e.dataset.act)&&!e.classList.contains('dis')&&e.tagName!=='SUMMARY').length", SKIP); seen = Counter(); k = 0
        while k < 400:
            r = pg.evaluate("""([S,k,seen])=>{const {ui:u}=window.__jeu,B=document.getElementById('sheetBody');const L=[...B.querySelectorAll('[data-act]')].filter(e=>!S.includes(e.dataset.act)&&!e.classList.contains('dis')&&e.tagName!=='SUMMARY');if(k>=L.length)return null;const e=L[k],a=e.dataset.act;if((seen[a]||0)>=3)return {a,skip:1};
              document.querySelectorAll('#sheetBody details').forEach(d=>d.open=true);const ds=[...B.querySelectorAll('details')];e.scrollIntoView({block:'center'});const lab=x=>x.querySelector('summary').textContent.replace(/[\\d\\s.,%+−·]+/g,' ').trim().slice(0,40);
              // repère : le bouton lui-même, sinon le titre ou la ligne juste au-dessus
              const id=u.pageId(),sig=x=>[x.dataset.act,JSON.stringify({...x.dataset,why:undefined})].join(),me=sig(e),twins=L.filter(x=>sig(x)===me).indexOf(e),y=e.getBoundingClientRect().top,d0=ds.length,w=x=>x.tagName==='H4'||x.tagName==='SUMMARY'?x.textContent.replace(/[\\d\\s.,%+−·]+/g,' ').trim():sig(x),h=[...B.querySelectorAll('h4,summary,[data-act]')].filter(x=>x!==e&&x.getBoundingClientRect().height).map(x=>[w(x),x.getBoundingClientRect().top]).filter(x=>x[1]<=y+1).reverse().slice(0,60);
              const old=ds.map(lab);e.click();window.__r={id,me,twins,y,h,old,a};return {a}}""", [SKIP, k, dict(seen)])
            k += 1
            if r is None: break
            if r.get('skip'): continue
            seen[r['a']] += 1; pg.wait_for_timeout(30)
            q = pg.evaluate("""()=>{const {ui:u}=window.__jeu,B=document.getElementById('sheetBody'),r=window.__r;document.getElementById('modal').hidden=true;if(!u.view||u.pageId()!==r.id)return {nav:1,a:r.a};const sig=x=>[x.dataset.act,JSON.stringify({...x.dataset,why:undefined})].join(),L=[...B.querySelectorAll('[data-act]')].filter(x=>sig(x)===r.me),e=L[r.twins];
              const ds=[...B.querySelectorAll('details')],closed=ds.filter(d=>!d.open).map(d=>d.querySelector('summary').textContent.replace(/[\\d\\s.,%+−·]+/g,' ').trim().slice(0,40)).filter(x=>r.old.includes(x));let dy=null,by='';if(e){dy=e.getBoundingClientRect().top-r.y;by='bouton'}else{const w=x=>x.tagName==='H4'||x.tagName==='SUMMARY'?x.textContent.replace(/[\\d\\s.,%+−·]+/g,' ').trim():sig(x),N=[...B.querySelectorAll('h4,summary,[data-act]')];for(const [s,t] of r.h){const H=N.filter(x=>w(x)===s).map(x=>x.getBoundingClientRect().top-t).sort((a,b)=>Math.abs(a)-Math.abs(b));if(H.length){if(dy==null||Math.abs(H[0])<Math.abs(dy))dy=H[0];by='voisin';if(Math.abs(dy)<=3)break}}}
              const max=B.scrollHeight-B.clientHeight;return {a:r.a,dy,by,closed,edge:B.scrollTop<=1||B.scrollTop>=max-2}}""")
            n['essais'] += 1; kinds[r['a']] += 1
            if q.get('nav'): n['navigation ' + q['a']] += 1; pg.evaluate("([v,t])=>{const {game:g,ui:u}=window.__jeu;if(v==='royaume'||v==='cour'){u.tab=t;u.open(v)}else if(v==='diplo'){u.diploTarget=g.embList('mu')[0].q;u.open(v)}else if(v==='site'){u.goSite(g.sites.find(s=>s.name==='Lahore').index);u.cityTab=t;u.renderSheet()}else u.open(v)}", [view, tab]); pg.wait_for_timeout(400); continue
            if q['closed'] or (q['dy'] is not None and abs(q['dy']) > 3 and not q['edge']): bad.append((view, tab, q))
    print(dict(n)); print('actions', len(kinds), ' '.join(sorted(kinds)))
    for x in bad[:40]: print('BOUGE', x)
    print('erreurs', errs[:5]); print('tout va bien' if not bad and not errs else f'{len(bad)} à revoir')
