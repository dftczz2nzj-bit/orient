// Garde les images du jeu sur l'appareil : elles s'affichent tout de suite aux visites suivantes.
// Seules les images de assets/ sont gardées ; le programme (pages, scripts) vient toujours du réseau, pour ne jamais rester sur une vieille version.
const NOM = 'orient-images', FRAIS = 24 * 3600 * 1000;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const q = e.request, u = new URL(q.url);
  if (q.method !== 'GET' || u.origin !== location.origin || !/\/assets\/.*\.(webp|png|jpe?g)$/.test(u.pathname) || q.headers.has('range')) return;
  e.respondWith((async () => {
    const c = await caches.open(NOM).catch(() => null); if (!c) return fetch(q);
    const garde = q.cache === 'reload' ? null : await c.match(q);
    const neuf = () => fetch(q).then(async (r) => { if (r.status === 200) await c.put(q, r.clone()).catch(() => {}); return r; });
    if (!garde) return neuf();
    // on sert la copie gardée sans attendre ; si elle date, on la rafraîchit derrière pour la fois suivante
    if (Date.now() - new Date(garde.headers.get('date') || 0).getTime() > FRAIS) e.waitUntil(neuf().catch(() => {}));
    return garde;
  })());
});
