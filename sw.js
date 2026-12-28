'use strict';
// Only static, public application files; no financial or account data is cached.
const CACHE = 'bud-shell-v83';
const SHELL = ['/','/index.html','/style.css','/statistics.css','/premium.css','/quick.css','/quick.js','/pilot.css','/pilot.js','/pilot-ui.js','/statistics.js','/app.js','/bank.js','/mobile.css','/mobile.js','/favicon.svg','/manifest.webmanifest','/icons/icon-180.png','/icons/icon-192.png','/icons/icon-512.png'];
const PATHS = new Set(SHELL);
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('bud-shell-') && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request, url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || !PATHS.has(url.pathname)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const response = await fetch(request);
      if(response.ok){try{await cache.put(request,response.clone())}catch{}}
      return response;
    } catch (error) {
      const saved = await cache.match(request); if(saved) return saved;
      if(request.mode === 'navigate'){const fallback = await cache.match('/'); if(fallback) return fallback;}
      return new Response('BUD : connexion requise pour le premier chargement.', {status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
    }
  })());
});

self.addEventListener('notificationclick',event=>{event.notification.close();event.waitUntil((async()=>{const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true}),client=windows.find(c=>new URL(c.url).origin===self.location.origin);if(client){await client.navigate('/#pilot');return client.focus()}return self.clients.openWindow('/#pilot')})())});
