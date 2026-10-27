// ============================================================================
// BotanIA - Service Worker para Notificaciones Web Push
// ============================================================================

self.addEventListener('install', () => {
  // Fuerza al Service Worker a activarse inmediatamente sin esperar que cierren pestañas
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  // Toma control de todas las pestañas abiertas de inmediato
  event.waitUntil(self.clients.claim());
});

// Escucha el evento push enviado desde el servidor (Google FCM / Apple APNs / Mozilla)
self.addEventListener('push', (event) => {
  if (!event.data) {
    return;
  }

  let title = '🌱 BotanIA';
  let options = {
    body: 'Tenés un aviso importante sobre tus plantas.',
    icon: '/logos/favicon.svg',
    badge: '/logos/favicon.svg',
    tag: 'botania-alert',
    data: {
      url: '/inicio'
    },
    vibrate: [200, 100, 200]
  };

  try {
    const payload = event.data.json();
    title = payload.title || title;
    options.body = payload.body || options.body;
    options.icon = payload.icon || options.icon;
    options.badge = payload.badge || options.badge;
    options.tag = payload.tag || options.tag;
    options.renotify = Boolean(options.tag);
    options.requireInteraction = payload.priority === 'urgent';
    if (payload.data?.url) {
      options.data.url = payload.data.url;
    }
  } catch (err) {
    // Si vino como texto plano en lugar de JSON
    options.body = event.data.text() || options.body;
  }

  event.waitUntil(self.registration.showNotification(title, options));
});

// Maneja el clic en la notificación del sistema operativo
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = event.notification.data?.url || '/inicio';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      // 1. Si la app ya está abierta en alguna pestaña, enfocarla y navegar a la ruta
      for (const client of windowClients) {
        if ('focus' in client) {
          if ('navigate' in client) {
            client.navigate(targetUrl);
          }
          return client.focus();
        }
      }
      // 2. Si no hay pestaña abierta, abrir una nueva con la ruta
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
