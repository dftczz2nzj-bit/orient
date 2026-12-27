// Deux méthodes du même nom dans le moteur s’écrasent : ce contrôle bloque la publication.
import fs from 'fs';
const D=new URL('../js/',import.meta.url).pathname; const m={}; 
for(const f of ['game.js',...fs.readdirSync(D+'engine').map(x=>'engine/'+x)]){ const seen=new Set(); for(const l of fs.readFileSync(D+f,'utf8').split('\n')){const r=/^  (?:async |get |set )?([a-zA-Z_]\w*)\([^)]*(?:\([^)]*\)[^)]*)*\) *\{/.exec(l); if(r&&!['if','for','while','switch','constructor','catch'].includes(r[1])){ (m[r[1]] ||= []).push(f);} } }
let n=0; for(const k in m) if(m[k].length>1){n++;console.log('DOUBLON',k,m[k].join(' '));} process.exit(n?1:0);
