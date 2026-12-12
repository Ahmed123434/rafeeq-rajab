import { useCallback, useEffect, useState } from 'react'
import { Card } from '../components/ui'
import { AdminDashboard } from '../components/AdminDashboard'
import {
  adminDeleteProfile,
  fetchAdminIds,
  fetchBoard,
  fetchIsBanned,
  firebaseConfigured,
  type BoardRow,
} from '../lib/firebase'
import { RAJAB_DAYS, clampDay, toArabicDigits } from '../lib/hijri'
import { useToday } from '../lib/hooks'
import { useAppState } from '../lib/store'

type Mode = 'today' | 'total'

export function LeaderboardView() {
  const { today } = useToday()
  const me = useAppState((s) => s.identity?.profileId)
  const [mode, setMode] = useState<Mode>('today')
  const [rows, setRows] = useState<BoardRow[] | null>(null)
  const [error, setError] = useState('')
  const [adminIds, setAdminIds] = useState<string[]>([])
  const [banned, setBanned] = useState(false)
  const [dashboard, setDashboard] = useState(false)

  const load = useCallback(() => {
    setError('')
    // نجلب قائمة الأدمن مع الترتيب حتى لا يظهر اسم الأدمن ولو لحظة
    Promise.all([fetchBoard(), fetchAdminIds().catch(() => [] as string[])])
      .then(([board, admins]) => {
        setAdminIds(admins)
        setRows(board)
      })
      .catch(() => setError('تعذّر تحميل الترتيب — تأكد من الاتصال بالإنترنت'))
  }, [])

  useEffect(() => {
    if (!firebaseConfigured) return
    load()
    if (me) fetchIsBanned(me).then(setBanned).catch(() => {})
  }, [load, me])

  const remove = async (r: BoardRow) => {
    if (!confirm(`حذف «${r.nickname || 'بدون اسم'}» من الترتيب؟\nلن يظهر مجدداً حتى لو استمر في استخدام التطبيق.`)) return
    try {
      await adminDeleteProfile(r.id, r.nickname)
      setRows((x) => x?.filter((y) => y.id !== r.id) ?? null)
    } catch {
      alert('تعذّر الحذف — تأكد من الاتصال ومن صلاحية الأدمن')
    }
  }

  if (!firebaseConfigured) {
    return (
      <Card className="mt-6 text-center leading-8">
        الترتيب غير مُفعّل بعد — يحتاج ربط التطبيق بمشروع Firebase (راجع ملف <b>FIREBASE_SETUP.md</b>).
      </Card>
    )
  }

  const day = clampDay(today)
  // التراكمي: متوسط كل الأيام من 1 حتى اليوم، والأيام غير المسجّلة = صفر
  const upTo = Math.min(RAJAB_DAYS, Math.max(1, today))
  const admin = !!me && adminIds.includes(me)
  // الأدمن مخفي عن الجميع؛ يرى نفسه فقط
  const scored = (rows ?? [])
    .filter((r) => !adminIds.includes(r.id) || r.id === me)
    .map((r) => {
      let sum = 0
      for (let d = 1; d <= upTo; d++) sum += r.days[String(d)] ?? 0
      return { ...r, value: mode === 'today' ? (r.days[String(day)] ?? 0) : Math.round(sum / upTo) }
    })
    .sort((a, b) => b.value - a.value || a.nickname.localeCompare(b.nickname, 'ar'))

  return (
    <div className="space-y-3 pt-4">
      <h1 className="text-center text-2xl font-semibold">الترتيب</h1>
      {admin && (
        <div className="space-y-1 text-center">
          <button onClick={() => setDashboard(true)} className="w-full rounded-2xl border border-gold bg-accent-soft px-4 py-2.5 font-semibold text-accent">
            📊 لوحة الأدمن
          </button>
          <p className="text-xs text-accent">وضع الأدمن: يمكنك حذف أي اسم من الترتيب</p>
          <AdminDashboard open={dashboard} onClose={() => setDashboard(false)} rows={rows ?? []} />
        </div>
      )}
      {banned && (
        <Card className="text-center text-sm leading-7">
          أُزيل اسمك من الترتيب. أعمالك ويومياتك ما زالت محفوظة على جهازك كما هي.
        </Card>
      )}
      <div className="grid grid-cols-2 gap-1 rounded-2xl bg-surface-2 p-1">
        {(['today', 'total'] as Mode[]).map((m) => (
          <button
            key={m}
            onClick={() => setMode(m)}
            className={`rounded-xl py-2 text-sm font-semibold ${mode === m ? 'bg-surface text-accent shadow-sm' : 'text-muted'}`}
          >
            {m === 'today' ? `ترتيب اليوم (${toArabicDigits(day)} رجب)` : 'الترتيب التراكمي'}
          </button>
        ))}
      </div>

      {error && <Card className="text-center text-sm">{error}</Card>}
      {!rows && !error && <p className="py-8 text-center text-muted">جارٍ التحميل…</p>}

      <ol className="space-y-2">
        {scored.map((r, i) => {
          const mine = r.id === me
          return (
            <li
              key={r.id}
              className={`flex items-center gap-3 rounded-2xl border px-4 py-3 ${
                mine ? 'border-accent bg-accent-soft' : 'border-line bg-surface'
              }`}
            >
              <span className={`w-7 text-center font-semibold ${i < 3 ? 'text-gold' : 'text-muted'}`}>{toArabicDigits(i + 1)}</span>
              <span className="min-w-0 flex-1 truncate">
                {r.nickname || 'بدون اسم'}
                {mine && <span className="ms-2 text-xs text-accent">(أنت{admin ? ' — مخفي عن الآخرين' : ''})</span>}
              </span>
              <span className="font-semibold">{toArabicDigits(r.value)}٪</span>
              {admin && !mine && (
                <button
                  onClick={() => remove(r)}
                  aria-label={`حذف ${r.nickname}`}
                  className="rounded-lg border border-line px-2 py-1 text-xs text-muted hover:text-accent"
                >
                  حذف
                </button>
              )}
            </li>
          )
        })}
      </ol>
      {rows && (
        <button onClick={load} className="mx-auto block text-sm text-accent">
          تحديث ↻
        </button>
      )}
      <p className="text-center text-xs leading-6 text-muted">
        يُشارَك فقط اسمك المستعار ونسبة إنجازك — لا تفاصيل الأعمال ولا اليوميات ولا الأهداف.
      </p>
    </div>
  )
}
