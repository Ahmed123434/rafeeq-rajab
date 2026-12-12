import { useEffect, useState } from 'react'
import { useAppState } from './store'
import { hijriDayAt, isNight } from './hijri'
import { hhmm, timesFor } from './prayer'

/** الوقت الحالي، يتحدّث كل 30 ثانية وعند العودة للتطبيق */
export function useNow() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const tick = () => setNow(new Date())
    const id = setInterval(tick, 30_000)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [])
  return now
}

/**
 * وقت المغرب والشروق المعتمدان: من موقع المستخدم إن حدّده (المغرب الحقيقي)،
 * وإلا الوقت التقريبي الثابت من الإعدادات.
 */
export function useSunTimes(now: Date) {
  const { sunset, sunrise, location } = useAppState((s) => s.settings)
  if (!location) return { sunset, sunrise }
  const t = timesFor(location, now)
  return { sunset: hhmm(t.maghrib), sunrise: hhmm(t.sunrise) }
}

/** رقم يوم رجب الحالي حسب وقت المغرب والإزاحة */
export function useToday() {
  const now = useNow()
  const offset = useAppState((s) => s.settings.offset)
  const { sunset } = useSunTimes(now)
  return { now, today: hijriDayAt(now, sunset, offset) }
}

/** يطبّق الثيم على <html> حسب الإعداد والوقت */
export function useThemeSync() {
  const now = useNow()
  const theme = useAppState((s) => s.settings.theme)
  const { sunset, sunrise } = useSunTimes(now)
  const resolved = theme === 'auto' ? (isNight(now, sunset, sunrise) ? 'dark' : 'light') : theme
  useEffect(() => {
    document.documentElement.dataset.theme = resolved
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', resolved === 'dark' ? '#13110d' : '#7a5c2e')
  }, [resolved])
  return resolved
}
