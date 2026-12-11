// Pages come from the network first, so updates arrive; the saved copy is used offline.
const CACHE = 'boots-3';
const PAGES = ['/', '/attendance/', '/plan/', '/ideas/', '/settings/'];
self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(async (c) => {
    const assets = new Set(['/manifest.json', '/icon.svg', '/icon-192.png']);
    await Promise.all(PAGES.map(async (p) => {
      const res = await fetch(p, { cache: 'reload' });
      if (!res.ok) throw new Error(p);
      await c.put(p, res.clone());
      for (const m of (await res.text()).matchAll(/\/_next\/static\/[^"'\\)\s]+/g)) assets.add(m[0]);
      assets.add(p + 'index.txt');
    }));
    await Promise.all([...assets].map((a) => c.add(a).catch(() => {})));
  }));
});
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const keep = (res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); } return res; };
  if (url.pathname.startsWith('/_next/static/')) e.respondWith(caches.match(e.request).then((hit) => hit || fetch(e.request).then(keep)));
  else e.respondWith(fetch(e.request).then(keep).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' ? caches.match('/') : Response.error())));
});
