// Jeu disponible hors ligne. Réseau d'abord (toujours la dernière version), copie locale en secours.
// Le préfixe est propre à ce jeu : le domaine dinjadeb.github.io est partagé avec d'autres jeux.
const PREFIX = 'quiz-noel-2-', CACHE = PREFIX + 'v1';
const FILES = ['./', 'questions.js', 'hero.jpg', 'avertissement.jpg', 'qod-duo.jpg', 'qr-code.png', 'manifest.webmanifest', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
  .then(() => self.clients.claim())));

self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  const ours = u.href.startsWith(self.registration.scope), font = /^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (r.method !== 'GET' || !(ours || font)) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const key = r.mode === 'navigate' ? self.registration.scope : r;
    const saved = await cache.match(key, { ignoreSearch: ours });
    if (font && saved) return saved;
    const net = fetch(r).then(res => {
      if (res.ok || res.type === 'opaque') e.waitUntil(cache.put(key, res.clone()));
      return res;
    });
    if (!saved) return net;
    // Réseau absent ou trop lent (4 s) : on prend la copie locale
    return Promise.race([net.catch(() => saved), new Promise(ok => setTimeout(ok, 4000, saved))]);
  })());
});
