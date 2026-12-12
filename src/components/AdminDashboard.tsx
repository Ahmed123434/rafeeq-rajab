import { useEffect, useState } from 'react'
import { fetchBannedCount, type BoardRow } from '../lib/firebase'
import { RAJAB_DAYS, clampDay, toArabicDigits } from '../lib/hijri'
import { useToday } from '../lib/hooks'
import { Sheet } from './ui'

/** الحد الآمن للمسجّلين على الخطة المجانية الحالية (راجع PROGRESS.md: السعة) */
const CAPACITY = 100
const DAY_MS = 86_400_000

function lastSeen(ms: number | null, now: number) {
  if (!ms) return '—'
  const days = Math.floor((now - ms) / DAY_MS)
  if (days <= 0) return 'اليوم'
  if (days === 1) return 'أمس'
  return `قبل ${toArabicDigits(days)} ${days <= 10 ? 'أيام' : 'يوماً'}`
}

/** لوحة الأدمن: عدد المسجّلين والنشاط ومتوسط الإنجاز (تُعرض للأدمن فقط) */
export function AdminDashboard({ open, onClose, rows }: { open: boolean; onClose: () => void; rows: BoardRow[] }) {
  const { now, today } = useToday()
  const [banned, setBanned] = useState<number | null>(null)

  useEffect(() => {
    if (open) fetchBannedCount().then(setBanned).catch(() => {})
  }, [open])

  const day = clampDay(today)
  const upTo = Math.min(RAJAB_DAYS, Math.max(1, today))
  const t = now.getTime()

  const users = rows
    .map((r) => {
      let sum = 0
      for (let d = 1; d <= upTo; d++) sum += r.days[String(d)] ?? 0
      return { ...r, today: r.days[String(day)] ?? 0, avg: Math.round(sum / upTo) }
    })
    .sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0))

  const total = users.length
  const activeToday = users.filter((u) => u.today > 0)
  const activeWeek = users.filter((u) => u.updatedAt && t - u.updatedAt < 7 * DAY_MS).length
  const avgToday = activeToday.length ? Math.round(activeToday.reduce((n, u) => n + u.today, 0) / activeToday.length) : 0
  const avgAll = total ? Math.round(users.reduce((n, u) => n + u.avg, 0) / total) : 0
  const usage = Math.round((total / CAPACITY) * 100)
  const warn = usage >= 70

  return (
    <Sheet open={open} onClose={onClose} title="📊 لوحة الأدمن">
      <div className="space-y-4">
        <div className={`rounded-2xl border p-4 ${warn ? 'border-red-500' : 'border-line'}`}>
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-semibold">المسجّلون</span>
            <span className="text-2xl font-semibold">
              {toArabicDigits(total)} <span className="text-base text-muted">/ {toArabicDigits(CAPACITY)}</span>
            </span>
          </div>
          <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-surface-2">
            <div
              className={`h-full rounded-full ${warn ? 'bg-red-500' : 'bg-accent'}`}
              style={{ width: `${Math.min(100, usage)}%` }}
            />
          </div>
          <p className={`mt-2 text-xs leading-6 ${warn ? 'text-red-500' : 'text-muted'}`}>
            {warn
              ? `اقتربت من حد الخطة المجانية (${toArabicDigits(usage)}٪) — حان وقت «تحسين السعة» ليتحمّل ٢٠٠٠ مستخدم.`
              : `استُخدم ${toArabicDigits(usage)}٪ من الحد الآمن للخطة المجانية.`}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 text-center">
          <Stat label={`سجّلوا أعمال يوم ${toArabicDigits(day)} رجب`} value={toArabicDigits(activeToday.length)} />
          <Stat label="فتحوا التطبيق هذا الأسبوع" value={toArabicDigits(activeWeek)} />
          <Stat label="متوسط إنجاز اليوم (للنشطين)" value={`${toArabicDigits(avgToday)}٪`} />
          <Stat label="متوسط الإنجاز العام" value={`${toArabicDigits(avgAll)}٪`} />
        </div>
        {banned !== null && <p className="text-center text-xs text-muted">حسابات حذفها الأدمن: {toArabicDigits(banned)}</p>}

        <div>
          <div className="mb-2 font-semibold">كل المستخدمين ({toArabicDigits(total)})</div>
          <div className="overflow-hidden rounded-2xl border border-line">
            <table className="w-full text-sm">
              <thead className="bg-surface-2 text-xs text-muted">
                <tr>
                  <th className="px-3 py-2 text-start font-semibold">الاسم</th>
                  <th className="px-2 py-2 font-semibold">اليوم</th>
                  <th className="px-2 py-2 font-semibold">العام</th>
                  <th className="px-2 py-2 font-semibold">آخر نشاط</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="max-w-[9rem] truncate px-3 py-2">{u.nickname || 'بدون اسم'}</td>
                    <td className={`px-2 py-2 text-center ${u.today >= 100 ? 'font-semibold text-gold' : ''}`}>{toArabicDigits(u.today)}٪</td>
                    <td className="px-2 py-2 text-center">{toArabicDigits(u.avg)}٪</td>
                    <td className="px-2 py-2 text-center text-xs text-muted">{lastSeen(u.updatedAt, t)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </Sheet>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-surface-2 p-3">
      <div className="text-xl font-semibold">{value}</div>
      <div className="text-xs leading-5 text-muted">{label}</div>
    </div>
  )
}
