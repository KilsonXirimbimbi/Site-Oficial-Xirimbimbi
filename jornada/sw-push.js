self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('push', e => { const a = e.data ? e.data.json() : {}; e.waitUntil(self.registration.showNotification(a.titulo || 'Xirimbimbi', { body: a.corpo, data: a.url, icon: '/apple-touch-icon.png' })); });
self.addEventListener('notificationclick', e => { e.notification.close();
  const d = String(e.notification.data || ''), url = d.startsWith('/jornada/') || d.startsWith('/clubi/') ? d : '/jornada/';
  e.waitUntil(clients.matchAll({ type: 'window' }).then(l => l[0] ? l[0].navigate(url).then(c => c.focus()).catch(() => clients.openWindow(url)) : clients.openWindow(url))); });
