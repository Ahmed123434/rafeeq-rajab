// تثبيت التطبيق على الشاشة الرئيسية: نلتقط حدث المتصفح مبكراً (قبل React) لنعرضه بزر لاحقاً.
import { useSyncExternalStore } from 'react'

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

let deferred: InstallPromptEvent | null = null
let installed = false
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault() // نعرضه بزرّنا بدل الشريط التلقائي
  deferred = e as InstallPromptEvent
  emit()
})
window.addEventListener('appinstalled', () => {
  installed = true
  deferred = null
  emit()
})

export const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true

/** آيفون/آيباد (آيباد الحديث يُعرّف نفسه كماك مع شاشة لمس) */
export const isIOS = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

export type InstallMode = 'installed' | 'prompt' | 'ios' | 'manual'

function mode(): InstallMode {
  if (installed || isStandalone()) return 'installed'
  if (deferred) return 'prompt'
  if (isIOS()) return 'ios'
  return 'manual'
}

/** طريقة التثبيت المتاحة على هذا الجهاز */
export function useInstallMode(): InstallMode {
  return useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    mode,
  )
}

/** يعرض نافذة التثبيت الأصلية (أندرويد/كروم). يُرجع true إن ثبّت المستخدم */
export async function promptInstall(): Promise<boolean> {
  if (!deferred) return false
  const e = deferred
  await e.prompt()
  const { outcome } = await e.userChoice
  deferred = null
  emit()
  return outcome === 'accepted'
}
