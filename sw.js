/* My Sick Hearth · service worker
   Guarda la app (no la música) para que abra sin internet y se pueda instalar.
   - Solo toca peticiones GET del mismo sitio. Google (inicio de sesión, Drive) pasa de largo, intacto.
   - La música de Drive vive en otra caché ('msh-drive-v1') que maneja la propia app: aquí no se toca.
   - Estrategia: responde al instante con lo guardado y, por detrás, baja la versión nueva.
     Por eso un cambio publicado se ve la SEGUNDA vez que abres la app. */
const CACHE = 'msh-pruebas-46d652c167';
const SHELL = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('msh-pruebas-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== location.origin) return;
  if (!u.pathname.startsWith(new URL('./', location.href).pathname)) return;
  const key = r.mode === 'navigate' ? './' : r;   // index.html, con o sin ?voz=1
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(key, { ignoreSearch: true });
    const net = fetch(r).then(res => {
      if (res && res.ok && res.type === 'basic') c.put(key, res.clone());
      return res;
    });
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
    return net;
  }));
});
