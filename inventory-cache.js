'use strict';

const cachePrefix = 'fresco-inventory-offline-';
const cacheName = cachePrefix + 'v1';
const home = new URL('./', self.location.href).href;

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.add(new Request(home, {cache:'reload'}));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith(cachePrefix) && name !== cacheName) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || request.mode !== 'navigate' ||
      url.origin !== self.location.origin || !['/', '/index.html'].includes(url.pathname)) return;
  event.respondWith((async () => {
    try {
      const response = await fetch(request);
      if (response.ok) {
        try {
          const cache = await caches.open(cacheName);
          await cache.put(home, response.clone());
        } catch {}
        return response;
      }
      if (response.status < 500) return response;
      return (await caches.match(home, {cacheName})) ?? response;
    } catch {
      return (await caches.match(home, {cacheName})) ??
        new Response('Сайт ще не збережено для роботи офлайн.', {
          status:503, headers:{'Content-Type':'text/plain; charset=utf-8'}
        });
    }
  })());
});
