// Service worker: keeps a copy of the app so it can open without internet. Sales data is NOT cached here (the app keeps its own copy).
const CACHE = 'sales-manager-v3';
const STATIC = ['cdnjs.cloudflare.com', 'cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com'];   // fixed-version libraries and fonts

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(['./', './index.html', './manifest.webmanifest', './icon-192.png'])));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

const store = (req, r) => {   // save a copy of good responses, then pass the response on
  if ((r.ok && r.status === 200) || r.type === 'opaque') { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
  return r;
};

self.addEventListener('fetch', e => {
  const req = e.request, u = new URL(req.url);
  if (req.method !== 'GET' || !u.protocol.startsWith('http') || u.hostname.endsWith('supabase.co')) return;   // not ours to handle

  if (STATIC.includes(u.hostname)) {   // libraries and fonts never change: saved copy first
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => store(req, r))));
    return;
  }

  e.respondWith(   // our own files: newest copy when online, saved copy when offline
    fetch(req).then(r => store(req, r)).catch(() => caches.match(req).then(m => m || caches.match('./index.html')))
  );
});