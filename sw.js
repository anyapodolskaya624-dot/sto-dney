// Офлайн-режим: оболочка приложения хранится на телефоне.
// Страница, настройки и справочник берутся из сети, когда она есть, чтобы обновления приходили сразу.
const V = 'sto-dney-v4';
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
  const fresh = same && (req.mode === 'navigate' || /\/$|\.html$|config\.js$|foods\.js$|manifest\.webmanifest$/.test(url.pathname));
  if (fresh){
    // Сайт ответил ошибкой (например, во время обновления) - открыть сохранённую копию, а не пустую страницу.
    const fromCache = () => caches.match(req).then(hit => hit || caches.match('./index.html'));
    e.respondWith(fetch(new Request(req.url, {cache:'no-cache', credentials:'same-origin'})).then(res => {
      if (res.ok){ const cp = res.clone(); caches.open(V).then(c => c.put(req, cp)); return res; }
      return fromCache().then(hit => hit || res);
    }).catch(() => fromCache()));
    return;
  }
  e.respondWith(caches.match(req).then(hit => {
    const net = fetch(req).then(res => { if (res && (res.ok || res.type === 'opaque')){ const cp = res.clone(); caches.open(V).then(c => c.put(req, cp)); } return res; }).catch(() => hit);
    return hit || net;
  }));
});
