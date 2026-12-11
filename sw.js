// Офлайн-режим: оболочка приложения хранится на телефоне.
// Страница и настройки открываются сразу из памяти телефона, а свежая версия скачивается в фоне
// и применяется при следующем открытии. Так приложение не висит на белом или чёрном экране, пока ждёт сеть.
const V = 'sto-dney-v11';
const SHELL = ['./', './index.html', './foods.js', './config.js', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const same = url.origin === self.location.origin;
  const cdn = url.hostname === 'cdn.jsdelivr.net' || url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (!same && !cdn) return;
  const shell = same && (req.mode === 'navigate' || /\/$|\.html$|config\.js$|foods\.js$|manifest\.webmanifest$/.test(url.pathname));
  if (shell){
    // Сначала копия с телефона, в фоне - запрос к сайту за свежей версией.
    const net = fetch(new Request(req.url, {cache:'no-cache', credentials:'same-origin'})).then(res => {
      if (res.ok){ const cp = res.clone(); caches.open(V).then(c => c.put(req, cp)); }
      return res;
    });
    e.waitUntil(net.then(() => {}, () => {}));
    e.respondWith(caches.match(req, {ignoreSearch:req.mode === 'navigate'}).then(hit => hit || (req.mode === 'navigate' ? caches.match('./index.html') : null)).then(hit => {
      if (hit) return hit;
      // На телефоне ещё ничего нет (первый запуск): ждём сайт.
      return net.catch(() => caches.match('./index.html'));
    }));
    return;
  }
  e.respondWith(caches.match(req).then(hit => {
    const net = fetch(req).then(res => { if (res && (res.ok || res.type === 'opaque')){ const cp = res.clone(); caches.open(V).then(c => c.put(req, cp)); } return res; }).catch(() => hit);
    return hit || net;
  }));
});
