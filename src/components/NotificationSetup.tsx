import { useEffect, useState } from 'react'
import { enablePush, isIOS, pushAvailability, requestLocalPermission, syncPushPrefs, type PushAvailability } from '../lib/notify'
import { updateSettings, useAppState } from '../lib/store'
import { buttonClass, inputClass } from './ui'

/** إعداد التذكير اليومي (يُستخدم في الإعداد الأول وفي الإعدادات) */
export function NotificationSetup() {
  const settings = useAppState((s) => s.settings)
  const pushToken = useAppState((s) => s.pushToken)
  const [avail, setAvail] = useState<PushAvailability | null>(null)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')

  useEffect(() => {
    pushAvailability().then(setAvail)
  }, [])

  const enable = async () => {
    setBusy(true)
    setMsg('')
    updateSettings({ reminderEnabled: true })
    try {
      if (avail === 'ok') {
        const ok = await enablePush()
        setMsg(ok ? 'تم تفعيل الإشعارات ✓' : 'لم يُمنح الإذن — سيظهر التذكير داخل التطبيق بدلاً من ذلك')
      } else {
        await requestLocalPermission()
        setMsg('سيظهر التذكير داخل التطبيق عند فتحه بعد وقت التذكير')
      }
    } catch {
      setMsg('تعذّر التفعيل الآن — سيظهر التذكير داخل التطبيق')
    }
    setBusy(false)
  }

  const change = (patch: Parameters<typeof updateSettings>[0]) => {
    updateSettings(patch)
    syncPushPrefs().catch(() => {})
  }

  return (
    <div className="space-y-3">
      <label className="flex items-center justify-between gap-3">
        <span>وقت التذكير اليومي</span>
        <input
          type="time"
          className={`${inputClass} w-32`}
          value={settings.reminderTime}
          onChange={(e) => change({ reminderTime: e.target.value })}
        />
      </label>

      {settings.reminderEnabled ? (
        <div className="flex items-center justify-between gap-2 text-sm">
          <span className="text-green">
            التذكير مفعّل {pushToken ? '(إشعارات Push)' : '(داخل التطبيق)'}
          </span>
          <div className="flex gap-3">
            {!pushToken && avail === 'ok' && (
              <button onClick={enable} className="text-accent" disabled={busy}>
                تفعيل Push
              </button>
            )}
            <button className="text-muted" onClick={() => change({ reminderEnabled: false })}>
              إيقاف
            </button>
          </div>
        </div>
      ) : (
        <button className={`${buttonClass} w-full`} onClick={enable} disabled={busy}>
          {busy ? 'جارٍ التفعيل…' : 'تفعيل التذكير اليومي'}
        </button>
      )}

      <label className="flex items-center justify-between gap-3 text-sm">
        <span>تنبيه قبل الليالي المهمة بساعة (الرغائب، النصف، المبعث)</span>
        <input
          type="checkbox"
          className="h-5 w-5 accent-[var(--accent)]"
          checked={settings.nightAlerts}
          onChange={(e) => change({ nightAlerts: e.target.checked })}
        />
      </label>

      {msg && <p className="text-sm text-accent">{msg}</p>}

      <div className="rounded-xl bg-surface-2 p-3 text-xs leading-6 text-muted">
        {avail === 'ios-needs-install' || isIOS() ? (
          <>
            على الآيفون: الإشعارات تحتاج iOS 16.4 أو أحدث، وأن تضيف التطبيق للشاشة الرئيسية أولاً (زر المشاركة ← «إضافة إلى الشاشة
            الرئيسية») ثم تفتحه من هناك وتفعّل الإشعارات.
          </>
        ) : (
          <>على أندرويد تعمل الإشعارات مباشرة من المتصفح، والأفضل إضافة التطبيق للشاشة الرئيسية.</>
        )}{' '}
        إن لم تتوفر الإشعارات، يظهر التذكير داخل التطبيق عند فتحه.
        {avail === 'not-configured' && ' (إشعارات Push غير مُعدّة بعد على الخادم.)'}
        {avail === 'denied' && ' (الإشعارات محظورة في إعدادات المتصفح لهذا الموقع.)'}
      </div>
    </div>
  )
}
