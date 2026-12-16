// Bei JEDER Auslieferung hochzählen, sonst sehen installierte Apps den alten Stand.
const CACHE = 'babyapp-v52';
const ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/rezepte.json',
  '/prep_guide.json',
  '/spielideen.json',
  '/entwicklung.json',
  '/tag_katalog.json',
  '/css/basis.css',
  '/css/bereiche.css',
  '/js/01-grundlagen.js',
  '/js/02-inhalte-zustand.js',
  '/js/03-oberflaeche-home.js',
  '/js/04-beikost.js',
  '/js/05-mehr-entwicklung.js',
  '/js/06-outfit.js',
  '/js/07-rezeptfilter.js',
  '/js/08-momente-erstes-jahr.js',
  '/js/09-sicherung-statistik-start.js',
  '/fonts/outfit-latin.woff2',
  '/fonts/figtree-latin.woff2',
  '/icon-192.png',
  '/icon-512.png',
  '/apple-touch-icon.png',
  '/icon-maskable-512.png',
  '/favicon.svg',
  '/favicon-32.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil((async()=>{
    const keys = await caches.keys();
    await Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)));
    await clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  // Statistik und Statistikseite nie aus dem Cache bedienen
  const u = new URL(e.request.url);
  if (u.pathname.startsWith('/api/') || u.pathname === '/statistik') return;
  if(e.request.mode === 'navigate'){
    e.respondWith((async()=>{
      try{
        const fresh = await fetch(e.request);
        const c = await caches.open(CACHE);
        c.put('/index.html', fresh.clone());
        return fresh;
      }catch(err){
        return (await caches.match('/index.html')) || Response.error();
      }
    })());
    return;
  }
  // Zuerst aus dem Netz: JSON-Inhalte (neue Rezepte kommen ohne Zutun an) und seit der Aufteilung auch
  // CSS und JavaScript, damit Skripte immer zum Stand der index.html passen (vorher stand der Code in index.html).
  if(e.request.url.endsWith('.json')||u.pathname.startsWith('/js/')||u.pathname.startsWith('/css/')){
    e.respondWith((async()=>{
      try{
        const fresh = await fetch(e.request);
        const c = await caches.open(CACHE);
        c.put(e.request, fresh.clone());
        return fresh;
      }catch(err){
        return (await caches.match(e.request)) || Response.error();
      }
    })());
    return;
  }
  // Cache-first for everything else (icons, assets)
  e.respondWith(
    caches.match(e.request).then(cached => cached || fetch(e.request))
  );
});

// Push notifications
self.addEventListener('push', e => {
  const data = e.data?.json() || {};
  e.waitUntil(
    self.registration.showNotification(data.title || 'Alles Baby', {
      body: data.body || '',
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      vibrate: [200, 100, 200],
    })
  );
});
