const CACHE = 'basma-personal-v3-offline-fix';
const FILES = ["./", "./index.html", "./manifest.json", "./icon-192.png", "./icon-512.png"];
self.addEventListener("install", e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(FILES)).then(()=>self.skipWaiting())
  );
});
self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.map(k => k !== CACHE ? caches.delete(k) : null))).then(()=>self.clients.claim())
  );
});
self.addEventListener("fetch", e => {
  // تجاهل طلبات غير GET
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request, {ignoreSearch: true}).then(cached => {
      if (cached) return cached;
      return fetch(e.request).then(res => {
        // خزن أي ملف من نفس الموقع عشان يشتغل بعد كده بدون نت
        if (res.ok && e.request.url.startsWith(self.location.origin)) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy));
        }
        return res;
      }).catch(() => {
        // لو بدون نت وطلب صفحة، رجع index.html من الكاش
        if (e.request.mode === 'navigate' || e.request.destination === 'document') {
          return caches.match("./index.html") || caches.match("index.html");
        }
        return caches.match(e.request);
      });
    })
  );
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  if (e.action === 'done') {
    // أرسل رسالة للتطبيق عشان يوقف المنبه
    e.waitUntil(self.clients.matchAll({type:'window', includeUncontrolled:true}).then(clients => {
      clients.forEach(c => c.postMessage({type:'STOP_ALARM'}));
      if (clients.length === 0) self.clients.openWindow('./index.html');
    }));
  } else if (e.action === 'snooze') {
    e.waitUntil(self.clients.matchAll({type:'window'}).then(clients => {
      clients.forEach(c => c.postMessage({type:'SNOOZE_ALARM'}));
    }));
  } else {
    e.waitUntil(self.clients.openWindow('./index.html'));
  }
});
