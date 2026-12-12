import { useEffect, useRef } from 'react'
import { checkAccount, deleteAccount, fetchIsAdmin, firebaseConfigured, pushScores } from './firebase'
import { dayProgress } from './progress'
import { RAJAB_DAYS } from './hijri'
import { SESSION_EPOCH, getState, setState, useAppState, type AppState } from './store'

/** خروج من الحساب إلى شاشة تسجيل الاسم (تبقى الأعمال واليوميات على الجهاز) */
function signOut() {
  setState((s) => ({
    ...s,
    identity: null,
    onboarded: false,
    pushToken: null,
    sessionEpoch: SESSION_EPOCH,
    settings: { ...s.settings, nickname: '' },
  }))
}

/**
 * عند فتح التطبيق: إن حُذف حساب هذا الجهاز من الخادم (من الأدمن أو من لوحة Firebase)
 * نعيده لشاشة البداية لاختيار اسم من جديد. الأعمال واليوميات تبقى على الجهاز.
 * لا نفعل شيئاً عند انقطاع الإنترنت أو أي خطأ — فقط عند تأكّد الحذف.
 */
export function useAccountCheck() {
  useEffect(() => {
    if (!firebaseConfigured) return
    const check = async () => {
      if (document.visibilityState !== 'visible') return
      if (getState().sessionEpoch < SESSION_EPOCH) {
        // إعادة ضبط عامة: الأدمن يبقى، والباقون يُحذف حسابهم ويعودون لشاشة الاسم
        const id = getState().identity
        try {
          if (id && (await fetchIsAdmin(id.profileId))) {
            setState((s) => ({ ...s, sessionEpoch: SESSION_EPOCH }))
          } else {
            if (id) await deleteAccount(id).catch(() => {})
            signOut()
            return
          }
        } catch {
          return // بدون إنترنت: نحاول لاحقاً
        }
      }
      const identity = getState().identity
      if (!identity) return
      checkAccount(identity)
        .then((status) => {
          if (status !== 'deleted' || getState().identity?.profileId !== identity.profileId) return
          signOut()
        })
        .catch(() => {})
    }
    void check()
    // وعند العودة للتطبيق، وكل ٥ دقائق أثناء فتحه
    document.addEventListener('visibilitychange', check)
    const id = setInterval(check, 5 * 60_000)
    return () => {
      document.removeEventListener('visibilitychange', check)
      clearInterval(id)
    }
  }, [])
}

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
