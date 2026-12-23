// Retirement worker: unregister the former Hub PWA without touching saved ROMs or other applications.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',event=>event.waitUntil(self.registration.unregister()));
