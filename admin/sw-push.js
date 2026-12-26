self.addEventListener('push', e => { const a = e.data ? e.data.json() : {}; e.waitUntil(self.registration.showNotification(a.titulo || 'Xirimbimbi', { body: a.corpo, icon: '/apple-touch-icon.png' })); });
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(clients.openWindow('/admin/')); });
