// إشعارات Web Push عبر FCM (يرسلها خادم GitHub Actions المجدول) + بديل داخل التطبيق.
import { getMessaging, getToken, isSupported } from 'firebase/messaging'
import { VAPID_KEY, deletePushPrefs, fb, firebaseConfigured, savePushPrefs } from './firebase'
import { getState, setState, type Settings } from './store'

export const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent)
export const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true

export type PushAvailability = 'ok' | 'ios-needs-install' | 'unsupported' | 'not-configured' | 'denied'

export async function pushAvailability(): Promise<PushAvailability> {
  if (!firebaseConfigured || !VAPID_KEY) return 'not-configured'
  if (isIOS() && !isStandalone()) return 'ios-needs-install'
  if (!('serviceWorker' in navigator) || !('Notification' in window) || !(await isSupported())) return 'unsupported'
  if (Notification.permission === 'denied') return 'denied'
  return 'ok'
}

function prefsFrom(settings: Settings, token: string) {
  return {
    token,
    reminderEnabled: settings.reminderEnabled,
    reminderTime: settings.reminderTime,
    nightAlerts: settings.nightAlerts,
    sunset: settings.sunset,
    offset: settings.offset,
    tzOffset: -new Date().getTimezoneOffset(),
  }
}

/** طلب الإذن وتسجيل الجهاز لاستقبال الإشعارات */
export async function enablePush(): Promise<boolean> {
  const permission = await Notification.requestPermission()
  if (permission !== 'granted') return false
  const registration = await navigator.serviceWorker.ready
  const token = await getToken(getMessaging(fb().app), { vapidKey: VAPID_KEY, serviceWorkerRegistration: registration })
  if (!token) return false
  setState((s) => ({ ...s, pushToken: token }))
  await savePushPrefs(prefsFrom(getState().settings, token))
  return true
}

/** تحديث وقت التذكير وغيره على الخادم بعد تغيير الإعدادات */
export async function syncPushPrefs() {
  const { pushToken, settings } = getState()
  if (!pushToken || !firebaseConfigured) return
  if (!settings.reminderEnabled && !settings.nightAlerts) {
    await deletePushPrefs()
    setState((s) => ({ ...s, pushToken: null }))
    return
  }
  await savePushPrefs(prefsFrom(settings, pushToken))
}

/** طلب إذن الإشعارات المحلية فقط (للتذكير داخل التطبيق إن لم يتوفر Push) */
export async function requestLocalPermission() {
  if (!('Notification' in window)) return false
  return (await Notification.requestPermission()) === 'granted'
}
