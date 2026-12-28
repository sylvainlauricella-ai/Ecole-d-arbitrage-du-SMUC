// Garde l'application, les leçons et les images sur l'appareil pour une utilisation sans réseau.
const CACHE = 'arbitrage-v5';
const BASE = ['./', 'index.html', 'style.css', 'app.js', 'lecteur.js', 'profils.js', 'rendu.js', 'cours.js', 'acces-cours.json', 'manifest.webmanifest', 'images/logo.png', 'images/icone-smuc-192.png',
  'polices/barlow-400-normal.woff2', 'polices/barlow-600-normal.woff2', 'polices/barlow-condensed-700-normal.woff2'];
const CONTENUS = ['contenu/debutants.txt', 'contenu/standard.txt', 'contenu/expert.txt'];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll([...BASE, ...CONTENUS]);
    const textes = await Promise.all(CONTENUS.map(async (u) => (await cache.match(u)).text()));
    const images = new Set(textes.join('\n').match(/^@ [^|\n]+/gm).map((l) => `images/${l.slice(2).trim()}.webp`));
    await Promise.allSettled([...images].map((u) => cache.add(u)));
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const nom of await caches.keys()) if (nom.startsWith('arbitrage-') && nom !== CACHE) await caches.delete(nom);
    await self.clients.claim();
  })());
});

// Réseau d'abord, pour recevoir les corrections de contenu ; copie locale si le réseau manque.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const r = await fetch(e.request);
      if (r.ok) cache.put(e.request, r.clone());
      return r;
    } catch (err) {
      const copie = await cache.match(e.request, { ignoreSearch: true });
      if (copie) return copie;
      throw err;
    }
  })());
});
