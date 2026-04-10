// Service Worker for Nourish PWA
// Handles background push notifications

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(clients.claim());
});

// Handle push notifications sent from the server
self.addEventListener('push', (event) => {
  const data = event.data ? event.data.json() : {};
  const title = data.title || 'Time to eat! 🍽';
  const options = {
    body: data.body || 'Your meal is coming up soon.',
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    vibrate: [200, 100, 200],
    tag: data.tag || 'meal-reminder',
    requireInteraction: true,
    data: { url: '/' },
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

// Handle notification click — open the app
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url === '/' && 'focus' in client) return client.focus();
      }
      if (clients.openWindow) return clients.openWindow('/');
    })
  );
});

// Handle scheduled alarm messages from the main app
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SCHEDULE_NOTIFICATION') {
    const { meal, food, delayMs, notifyBefore } = event.data;
    setTimeout(() => {
      self.registration.showNotification(`${meal} time! 🍽`, {
        body: `${food} is up in ${notifyBefore} minutes`,
        icon: '/icon-192.png',
        vibrate: [200, 100, 200, 100, 200],
        tag: `meal-${meal}`,
        requireInteraction: true,
      });
    }, delayMs);
  }
});