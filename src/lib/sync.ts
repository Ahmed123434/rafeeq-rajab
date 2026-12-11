import { useEffect, useRef } from 'react'
import { firebaseConfigured, pushScores } from './firebase'
import { dayProgress } from './progress'
import { RAJAB_DAYS } from './hijri'
import { useAppState, type AppState } from './store'

export function scoresMap(s: AppState): Record<string, number> {
  const out: Record<string, number> = {}
  for (let d = 1; d <= RAJAB_DAYS; d++) {
    const p = dayProgress(d, s).percent
    if (p > 0) out[String(d)] = p
  }
  return out
}

/** يرفع (الاسم المستعار + نسب الإنجاز) بعد كل تعديل، مع تأخير بسيط لتجميع النقرات */
export function useLeaderboardSync() {
  const s = useAppState((x) => x)
  const key = JSON.stringify([s.identity?.profileId, s.settings.nickname, scoresMap(s)])
  const last = useRef<string>('')
  useEffect(() => {
    if (!firebaseConfigured || !s.identity || key === last.current) return
    const id = setTimeout(() => {
      const [profileId, nickname, days] = JSON.parse(key)
      pushScores(profileId, nickname, days)
        .then(() => (last.current = key))
        .catch(() => {
          // بدون إنترنت: سيُعاد المحاولة عند التعديل التالي أو فتح التطبيق
        })
    }, 1500)
    return () => clearTimeout(id)
  }, [key, s.identity])
}
