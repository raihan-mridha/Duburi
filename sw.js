/* Duburi Web Push Service Worker — Native Chrome/Edge/Firefox/Safari Device Notifications */
self.addEventListener('install', function (event) {
  self.skipWaiting();
});

self.addEventListener('activate', function (event) {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', function (event) {
  let payload = {
    title: 'Duburi',
    body: 'You have a new notification.',
    href: 'notifications.html',
    tag: 'duburi-notif'
  };
  try {
    if (event.data) {
      const parsed = event.data.json();
      if (parsed && typeof parsed === 'object') {
        payload = Object.assign(payload, parsed);
      }
    }
  } catch (_) {
    try {
      const txt = event.data ? event.data.text() : '';
      if (txt) payload.body = txt;
    } catch (__) {}
  }

  const targetUrl = new URL(payload.href || 'notifications.html', self.location.origin).href;
  const options = {
    body: String(payload.body || '').slice(0, 220),
    icon: '/assets/img/favicon.svg',
    badge: '/assets/img/favicon.svg',
    tag: String(payload.tag || 'duburi-notif'),
    renotify: true,
    vibrate: [120, 60, 120],
    data: { url: targetUrl }
  };

  event.waitUntil(
    self.registration.showNotification(String(payload.title || 'Duburi'), options)
  );
});

self.addEventListener('notificationclick', function (event) {
  event.notification.close();
  const targetUrl = (event.notification && event.notification.data && event.notification.data.url)
    ? event.notification.data.url
    : (self.location.origin + '/notifications.html');

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (clientList) {
      for (let i = 0; i < clientList.length; i++) {
        const c = clientList[i];
        if (c && c.url && c.url.indexOf(self.location.origin) === 0) {
          if (typeof c.navigate === 'function') {
            return c.navigate(targetUrl).then(function (navC) {
              return (navC || c).focus();
            }).catch(function () {
              return c.focus();
            });
          }
          return c.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
