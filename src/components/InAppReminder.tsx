import { useEffect } from 'react'
import { clampDay, parseTime } from '../lib/hijri'
import { useToday } from '../lib/hooks'
import { dayProgress } from '../lib/progress'
import { setState, useAppState } from '../lib/store'

/**
 * التذكير البديل داخل التطبيق: بعد وقت التذكير، إن لم تكتمل أعمال اليوم،
 * يظهر شريط أعلى الصفحة (ويُعرض إشعار محلي إن كان التطبيق مفتوحاً والإذن ممنوحاً).
 */
export function InAppReminder() {
  const { now, today } = useToday()
  const s = useAppState((x) => x)
  const { reminderEnabled, reminderTime } = s.settings
  const dateKey = now.toDateString()
  const minutes = now.getHours() * 60 + now.getMinutes()
  const due =
    reminderEnabled &&
    today >= 1 &&
    today <= 30 &&
    minutes >= parseTime(reminderTime) &&
    s.reminderDismissed !== dateKey &&
    dayProgress(clampDay(today), s).percent < 100

  useEffect(() => {
    // إشعار محلي مرة واحدة في اليوم إن لم يكن الجهاز مسجّلاً في Push
    if (!due || s.pushToken || !('Notification' in window) || Notification.permission !== 'granted') return
    const flag = `rafeeq-local-notified:${dateKey}`
    try {
      if (localStorage.getItem(flag)) return
      localStorage.setItem(flag, '1')
    } catch {
      return
    }
    navigator.serviceWorker?.ready
      .then((r) => r.showNotification('رفيق رجب', { body: 'حان وقت تسجيل أعمال اليوم', icon: 'icon-192.png', lang: 'ar', dir: 'rtl' }))
      .catch(() => {})
  }, [due, dateKey, s.pushToken])

  if (!due) return null
  return (
    <div className="sticky top-0 z-30 -mx-4 mb-2 flex items-center justify-between gap-2 bg-accent px-4 py-2.5 text-sm text-accent-ink">
      <span>🌙 حان وقت تسجيل أعمال اليوم</span>
      <button onClick={() => setState((x) => ({ ...x, reminderDismissed: dateKey }))} className="rounded-lg px-2 py-0.5 underline">
        لاحقاً
      </button>
    </div>
  )
}
