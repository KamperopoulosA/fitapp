const CACHE_NAME = 'density-coach-shell-v4';
const APP_SHELL = ['/', '/index.html', '/manifest.webmanifest'];

self.addEventListener('install', (event) => {
  event.waitUntil(fetch('/shell-assets.json', { cache: 'no-store' }).then(response => response.json()).then(assets => caches.open(CACHE_NAME).then(cache => cache.addAll([...APP_SHELL, ...assets].map(url => new Request(url, { cache: 'reload' }))))));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key.startsWith('density-coach-shell-') && key !== CACHE_NAME).map((key) => caches.delete(key))),
    ),
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) {
    return;
  }
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).then(response => {
      if (response.ok) { const copy = response.clone(); event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.put('/index.html', copy))); }
      return response;
    }).catch(() => caches.match('/index.html', { ignoreVary: true })));
    return;
  }
  event.respondWith(
    caches.match(request, { ignoreVary: true }).then((cached) =>
      cached ??
      fetch(request).then((response) => {
        const copy = response.clone();
        if (response.ok && new URL(request.url).origin === self.location.origin) event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)));
        return response;
      }),
    ),
  );
});
