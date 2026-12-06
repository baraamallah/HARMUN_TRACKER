const offlineCache = 'harmun-offline-v2';
const offlinePage = '/offline.html';

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(offlineCache);
    await cache.add(new Request(offlinePage, { cache: 'reload', credentials: 'omit' }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith('harmun-offline-') && key !== offlineCache) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || event.request.mode !== 'navigate' ||
      new URL(event.request.url).origin !== self.location.origin) return;

  event.respondWith(fetch(event.request).catch(async () => {
    const cache = await caches.open(offlineCache);
    return await cache.match(offlinePage) || Response.error();
  }));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow('/in-session?notifications=1'));
});
