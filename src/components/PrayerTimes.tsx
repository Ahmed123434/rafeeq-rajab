import { useState } from 'react'
import { CITIES, PRAYER_NAMES, nextPrayer, timesFor, type Place } from '../lib/prayer'
import { toArabicDigits } from '../lib/hijri'
import { updateSettings, useAppState } from '../lib/store'
import { Card, Sheet, buttonClass } from './ui'

const fmt = (d: Date) =>
  toArabicDigits(d.toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true }).replace(/\s?(am|pm)/i, ''))

function remaining(ms: number) {
  const m = Math.max(0, Math.round(ms / 60000))
  const h = Math.floor(m / 60)
  const mm = m % 60
  if (h === 0) return `${toArabicDigits(mm)} دقيقة`
  return `${toArabicDigits(h)} س ${toArabicDigits(mm)} د`
}

/** بطاقة أوقات الصلاة في الصفحة الرئيسية */
export function PrayerTimesCard({ now }: { now: Date }) {
  const location = useAppState((s) => s.settings.location)
  const [picker, setPicker] = useState(false)

  if (!location) {
    return (
      <>
        <Card className="flex items-center gap-3">
          <div className="text-2xl">🕌</div>
          <div className="min-w-0 flex-1 text-sm leading-6">
            <div className="font-semibold">أوقات الصلاة</div>
            <div className="text-xs text-muted">حدّد مدينتك لعرض الأوقات وبدء اليوم الهجري عند المغرب الحقيقي</div>
          </div>
          <button className={`${buttonClass} px-3 py-2 text-sm`} onClick={() => setPicker(true)}>
            تحديد
          </button>
        </Card>
        <LocationPicker open={picker} onClose={() => setPicker(false)} />
      </>
    )
  }

  const t = timesFor(location, now)
  const next = nextPrayer(location, now)
  const rows: [string, Date][] = [
    ['الفجر', t.fajr],
    ['الشروق', t.sunrise],
    ['الظهر', t.dhuhr],
    ['المغرب', t.maghrib],
    ['منتصف الليل', t.midnight],
  ]

  return (
    <>
      <Card className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-xs text-muted">🕌 الصلاة القادمة — {location.name}</div>
            <div className="text-lg font-semibold">
              {PRAYER_NAMES[next.key]} <span className="text-accent">{fmt(next.at)}</span>
            </div>
          </div>
          <div className="rounded-xl bg-accent-soft px-3 py-1.5 text-center text-sm text-accent">
            باقي
            <div className="font-semibold">{remaining(next.at.getTime() - now.getTime())}</div>
          </div>
        </div>
        <div className="grid grid-cols-5 gap-1 text-center">
          {rows.map(([name, at]) => {
            const isNext = at.getTime() === next.at.getTime()
            return (
              <div key={name} className={`rounded-lg py-1.5 ${isNext ? 'bg-accent text-accent-ink' : 'bg-surface-2'}`}>
                <div className={`text-[11px] ${isNext ? '' : 'text-muted'}`}>{name}</div>
                <div className="text-sm font-semibold">{fmt(at)}</div>
              </div>
            )
          })}
        </div>
        <button className="block w-full text-center text-xs text-muted" onClick={() => setPicker(true)}>
          تغيير المدينة · الحساب الجعفري (معهد طهران)
        </button>
      </Card>
      <LocationPicker open={picker} onClose={() => setPicker(false)} />
    </>
  )
}

/** اختيار المدينة: تلقائياً من موقع الجهاز أو من القائمة */
export function LocationPicker({ open, onClose }: { open: boolean; onClose: () => void }) {
  const current = useAppState((s) => s.settings.location)
  const [status, setStatus] = useState('')

  const choose = (p: Place | null) => {
    updateSettings({ location: p })
    onClose()
  }

  const detect = () => {
    if (!('geolocation' in navigator)) return setStatus('جهازك لا يدعم تحديد الموقع — اختر مدينتك من القائمة')
    setStatus('جارٍ تحديد موقعك…')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setStatus('')
        choose({ name: 'موقعي الحالي', lat: +pos.coords.latitude.toFixed(3), lng: +pos.coords.longitude.toFixed(3) })
      },
      () => setStatus('لم يُسمح بتحديد الموقع — اختر مدينتك من القائمة'),
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 3600_000 },
    )
  }

  return (
    <Sheet open={open} onClose={onClose} title="مدينتك لأوقات الصلاة">
      <div className="space-y-3">
        <button className={`${buttonClass} w-full`} onClick={detect}>
          📍 تحديد موقعي تلقائياً
        </button>
        {status && <p className="text-center text-sm text-accent">{status}</p>}
        <p className="text-xs leading-6 text-muted">يُحفظ الموقع على جهازك فقط، وتُحسب الأوقات بدون إنترنت.</p>
        <ul className="divide-y divide-line rounded-2xl border border-line">
          {CITIES.map((c) => (
            <li key={c.name}>
              <button
                className={`flex w-full items-center justify-between px-4 py-2.5 text-start ${current?.name === c.name ? 'font-semibold text-accent' : ''}`}
                onClick={() => choose(c)}
              >
                {c.name}
                {current?.name === c.name && <span>✓</span>}
              </button>
            </li>
          ))}
        </ul>
        {current && (
          <button className="w-full text-sm text-muted" onClick={() => choose(null)}>
            إلغاء الموقع والعودة للوقت التقريبي الثابت
          </button>
        )}
      </div>
    </Sheet>
  )
}
