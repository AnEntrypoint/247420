const CACHE = 'page-__VERSION__';

self.addEventListener('install', (event) => {
    event.waitUntil(caches.open(CACHE).then((cache) => cache.add(new Request('/', { cache: 'no-cache' }))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
    event.waitUntil(caches.keys()
        .then((names) => Promise.all(names.filter((name) => name !== CACHE).map((name) => caches.delete(name))))
        .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
    const url = new URL(event.request.url);
    if (event.request.mode !== 'navigate' || url.origin !== location.origin || url.pathname !== '/') return;
    const fresh = fetch('/', { cache: 'no-cache' }).then(async (response) => {
        if (response.ok) await (await caches.open(CACHE)).put('/', response.clone());
        return response;
    });
    event.waitUntil(fresh.catch((error) => console.warn('page refresh failed', error)));
    event.respondWith(caches.match('/', { cacheName: CACHE }).then((cached) => cached || fresh));
});
