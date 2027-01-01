// BNKhub Service Worker — Offline Mode, Asset/Image/API Caching & Push Notifications
const CACHE_VERSION = 'v6';
const STATIC_CACHE = `bnkhub-static-${CACHE_VERSION}`;
const IMAGE_CACHE = `bnkhub-images-${CACHE_VERSION}`;
const API_CACHE = `bnkhub-api-${CACHE_VERSION}`;
const META_CACHE = 'bnkhub-meta-v1';
const INACTIVITY_THRESHOLD_MS = 1000 * 60 * 60 * 20; // 20 hours

const APP_SHELL_URLS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/icon.png',
  '/logo.png',
  '/promo-ad.jpg',
];

const MAX_IMAGE_ENTRIES = 200;
const MAX_API_ENTRIES = 80;

async function trimCache(cacheName, maxItems) {
  try {
    const cache = await caches.open(cacheName);
    const keys = await cache.keys();
    if (keys.length > maxItems) {
      const toDelete = keys.slice(0, keys.length - maxItems);
      await Promise.all(toDelete.map((req) => cache.delete(req)));
    }
  } catch {
    // Ignore cache trim errors
  }
}

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => {
      return Promise.allSettled(
        APP_SHELL_URLS.map((url) => cache.add(new Request(url, { cache: 'reload' })).catch(() => null))
      );
    })
  );
});

self.addEventListener('activate', (event) => {
  const validCaches = new Set([STATIC_CACHE, IMAGE_CACHE, API_CACHE, META_CACHE]);
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.map((key) => {
            if (!validCaches.has(key)) {
              return caches.delete(key);
            }
            return Promise.resolve();
          })
        )
      )
      .then(() => self.clients.claim())
      .then(async () => {
        // A new SW version means old caches (possibly containing broken/stale
        // assets or HTML) were just deleted. Reload open pages once so any
        // client stuck on a black screen recovers immediately.
        try {
          const clientList = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
          await Promise.all(
            clientList.map((client) => {
              if (client.url && client.url.startsWith(self.location.origin)) {
                return client.navigate(client.url).catch(() => null);
              }
              return Promise.resolve();
            })
          );
        } catch {
          // Ignore navigation errors
        }
      })
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // 1. TMDB Images (Cache-First with background refresh)
  if (url.hostname === 'image.tmdb.org') {
    event.respondWith(
      caches.open(IMAGE_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        try {
          const response = await fetch(request);
          if (response && response.ok) {
            cache.put(request, response.clone());
            trimCache(IMAGE_CACHE, MAX_IMAGE_ENTRIES);
          }
          return response;
        } catch {
          return cached || new Response('', { status: 504, statusText: 'Offline' });
        }
      })
    );
    return;
  }

  // 2. TMDB API & Supabase JSON (Network-First, fallback to cache when offline)
  if (url.hostname === 'api.themoviedb.org') {
    event.respondWith(
      caches.open(API_CACHE).then(async (cache) => {
        try {
          const response = await fetch(request);
          if (response && response.ok) {
            cache.put(request, response.clone());
            trimCache(API_CACHE, MAX_API_ENTRIES);
          }
          return response;
        } catch {
          const cached = await cache.match(request);
          if (cached) return cached;
          return new Response(JSON.stringify({ results: [], offline: true }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }
      })
    );
    return;
  }

  // 3. Same-origin SPA navigation requests (Network-First, fallback to cached /index.html)
  if (request.mode === 'navigate' && url.origin === self.location.origin) {
    event.respondWith(
      fetch(request, { cache: 'no-store' })
        .then((response) => {
          const ct = (response && response.headers.get('content-type')) || '';
          if (response && response.ok && ct.includes('text/html')) {
            const copy = response.clone();
            caches.open(STATIC_CACHE).then((cache) => {
              cache.put('/index.html', copy);
              cache.put('/', response.clone());
            }).catch(() => {});
          }
          return response;
        })
        .catch(async () => {
          const cache = await caches.open(STATIC_CACHE);
          return (
            (await cache.match('/index.html')) ||
            (await cache.match('/')) ||
            new Response('Offline', { status: 503, headers: { 'Content-Type': 'text/plain' } })
          );
        })
    );
    return;
  }

  // 4. Same-origin hashed build assets (/assets/*.js|css) -> Network-First with
  // content-type validation. NEVER cache or serve an HTML SPA-fallback response
  // for a script/style URL: that causes "Expected a JavaScript module script
  // but the server responded with text/html" and a permanent black screen.
  if (url.origin === self.location.origin && url.pathname.startsWith('/assets/')) {
    const isCss = /\.css$/i.test(url.pathname);
    const isJs = /\.(m?js)$/i.test(url.pathname);
    const expected = isCss ? 'text/css' : isJs ? 'javascript' : '';
    event.respondWith(
      caches.open(STATIC_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        const cacheValid =
          cached && (!expected || (cached.headers.get('content-type') || '').includes(expected));
        if (cached && !cacheValid) {
          await cache.delete(request).catch(() => {});
        }
        try {
          const response = await fetch(request, { cache: 'no-store' });
          const ct = (response.headers.get('content-type') || '').toLowerCase();
          const validType = !expected || ct.includes(expected);
          if (response.ok && validType && !ct.includes('text/html')) {
            cache.put(request, response.clone()).catch(() => {});
            return response;
          }
          // Invalid (e.g. HTML fallback for a missing chunk): use valid cache if any,
          // otherwise return an error so the app's chunk-recovery path can run.
          if (cacheValid) return cached;
          return new Response('', { status: 504, statusText: 'Asset unavailable' });
        } catch {
          return cached && cacheValid
            ? cached
            : new Response('', { status: 504, statusText: 'Offline' });
        }
      })
    );
    return;
  }

  // 5. Other same-origin static files (icons, images, manifest) ->
  // Stale-While-Revalidate, but never store HTML under a non-HTML URL.
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.open(STATIC_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        const fetchPromise = fetch(request)
          .then((response) => {
            const ct = (response.headers.get('content-type') || '').toLowerCase();
            if (response && response.ok && !ct.includes('text/html')) {
              cache.put(request, response.clone()).catch(() => {});
            }
            return response;
          })
          .catch(() => cached || new Response('', { status: 504, statusText: 'Offline' }));
        return cached || fetchPromise;
      })
    );
  }
});

self.addEventListener('push', (event) => {
  let data = { title: 'BNKhub', body: 'محتوى جديد متوفر الآن!', url: '/' };
  try {
    if (event.data) data = { ...data, ...event.data.json() };
  } catch {
    if (event.data) data.body = event.data.text();
  }

  const options = {
    body: data.body,
    icon: '/icon.png',
    badge: '/icon.png',
    vibrate: [100, 50, 100],
    data: {
      url: data.url || '/',
    },
  };

  event.waitUntil(self.registration.showNotification(data.title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = event.notification?.data?.url || '/';
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if ('focus' in client) {
          client.navigate(targetUrl);
          return client.focus();
        }
      }
      return clients.openWindow(targetUrl);
    })
  );
});

// Store last visit state from client pages
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'UPDATE_LAST_VISIT') {
    event.waitUntil(
      caches.open(META_CACHE).then((cache) =>
        cache.put(
          '/meta/last-visit',
          new Response(
            JSON.stringify({
              timestamp: event.data.timestamp || Date.now(),
              lang: event.data.lang || 'ar',
              enabled: Boolean(event.data.enabled),
            }),
            { headers: { 'Content-Type': 'application/json' } }
          )
        )
      )
    );
  }
});

// Background Periodic Sync: notify user if they haven't visited today (>= 20h)
self.addEventListener('periodicsync', (event) => {
  if (event.tag !== 'bnkhub-inactivity-check') return;

  event.waitUntil(
    (async () => {
      try {
        const cache = await caches.open(META_CACHE);
        const res = await cache.match('/meta/last-visit');
        if (!res) return;

        const data = await res.json();
        if (!data.enabled) return;

        const now = Date.now();
        const lastVisit = Number(data.timestamp || 0);
        const lastNotif = Number(data.lastNotif || 0);

        const INACTIVITY_SHORT_MS = 1000 * 60 * 60 * 6; // 6 hours
        if (
          lastVisit > 0 &&
          now - lastVisit >= INACTIVITY_SHORT_MS &&
          now - lastNotif >= INACTIVITY_SHORT_MS
        ) {
          const lang = data.lang || 'ar';
          const isLong = now - lastVisit >= INACTIVITY_THRESHOLD_MS;
          const arMessages = [
            { title: 'اشتقنا لك في BNKhub! 🎬', body: 'لم تدخل اليوم — أفلام ومسلسلات جديدة وحلقات محدثة بانتظارك!' },
            { title: '🔥 أحدث الأفلام الرائجة اليوم', body: 'شاهد أجدد الإصدارات بجودة 4K مجاناً على BNKhub!' },
            { title: '⏯️ لا تنسَ متابعة مسلسلاتك', body: 'تصفح آخر الحلقات المضافة وأكمل مشاهدتك الآن!' },
          ];
          const picked = isLong
            ? arMessages[0]
            : arMessages[Math.floor(Math.random() * arMessages.length)];

          const title =
            lang === 'ar'
              ? picked.title
              : lang === 'fr'
              ? 'Vous nous manquez sur BNKhub ! 🎬'
              : 'We miss you on BNKhub! 🎬';
          const body =
            lang === 'ar'
              ? picked.body
              : lang === 'fr'
              ? "Vous n'êtes pas passé récemment — de nouveaux films et séries vous attendent !"
              : "You haven't visited recently — new movies & episodes are waiting for you!";

          await self.registration.showNotification(title, {
            body,
            icon: '/icon.png',
            badge: '/icon.png',
            tag: 'bnkhub-daily-reminder',
            data: { url: '/' },
          });

          await cache.put(
            '/meta/last-visit',
            new Response(
              JSON.stringify({ ...data, lastNotif: now }),
              { headers: { 'Content-Type': 'application/json' } }
            )
          );
        }
      } catch {
        // Ignore background sync errors
      }
    })()
  );
});
