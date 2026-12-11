/// <reference lib="webworker" />
// Service Worker: العمل بدون إنترنت (precache) + استقبال إشعارات Push من FCM.
import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching'
import { NavigationRoute, registerRoute } from 'workbox-routing'
import { clientsClaim } from 'workbox-core'
import { CacheFirst } from 'workbox-strategies'
import { ExpirationPlugin } from 'workbox-expiration'
import { CacheableResponsePlugin } from 'workbox-cacheable-response'

declare const self: ServiceWorkerGlobalScope

self.skipWaiting()
clientsClaim()
cleanupOutdatedCaches()
precacheAndRoute(self.__WB_MANIFEST)
registerRoute(new NavigationRoute(createHandlerBoundToURL('index.html')))

// صفحات القرآن: من الذاكرة أولاً، فما قُرئ مرة يعمل بدون إنترنت
registerRoute(
  ({ url }) => url.origin === 'https://api.alquran.cloud',
  new CacheFirst({
    cacheName: 'quran-pages',
    plugins: [
      new CacheableResponsePlugin({ statuses: [200] }),
      new ExpirationPlugin({ maxEntries: 700, maxAgeSeconds: 60 * 60 * 24 * 365 }),
    ],
  }),
)

type FcmPayload = {
  notification?: { title?: string; body?: string }
  data?: Record<string, string>
}

self.addEventListener('push', (event) => {
  let payload: FcmPayload = {}
  try {
    payload = event.data?.json() ?? {}
  } catch {
    payload = { data: { body: event.data?.text() ?? '' } }
  }
  const title = payload.data?.title ?? payload.notification?.title ?? 'رفيق رجب'
  const body = payload.data?.body ?? payload.notification?.body ?? 'حان وقت تسجيل أعمال اليوم'
  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: 'icon-192.png',
      badge: 'icon-192.png',
      lang: 'ar',
      dir: 'rtl',
      tag: payload.data?.tag ?? 'daily',
    }),
  )
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      const existing = list.find((c) => 'focus' in c)
      if (existing) return (existing as WindowClient).focus()
      return self.clients.openWindow(self.registration.scope)
    }),
  )
})
