import { useEffect, useState } from 'react'
import { useAppState } from './store'
import { hijriDayAt, isNight } from './hijri'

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

/** رقم يوم رجب الحالي حسب وقت الغروب والإزاحة */
export function useToday() {
  const now = useNow()
  const { sunset, offset } = useAppState((s) => s.settings)
  return { now, today: hijriDayAt(now, sunset, offset) }
}

/** يطبّق الثيم على <html> حسب الإعداد والوقت */
export function useThemeSync() {
  const now = useNow()
  const { theme, sunset, sunrise } = useAppState((s) => s.settings)
  const resolved = theme === 'auto' ? (isNight(now, sunset, sunrise) ? 'dark' : 'light') : theme
  useEffect(() => {
    document.documentElement.dataset.theme = resolved
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', resolved === 'dark' ? '#13110d' : '#7a5c2e')
  }, [resolved])
  return resolved
}
