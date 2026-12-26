self.addEventListener('push', e => { const a = e.data ? e.data.json() : {}; e.waitUntil(self.registration.showNotification(a.titulo || 'Xirimbimbi', { body: a.corpo, data: a.url, icon: '/apple-touch-icon.png' })); });
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('notificationclick', e => { e.notification.close();
  const d = String(e.notification.data || ''), url = d.startsWith('/admin/') ? d : '/admin/';
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => {
    const painel = l.find(c => new URL(c.url).pathname.startsWith('/admin'));
    if (!painel) return clients.openWindow(url);
    painel.postMessage({ abrir: url }); return painel.focus(); })); });
