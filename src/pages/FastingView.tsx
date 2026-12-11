import { DEFAULT_FAST_NOTES } from '../data/deeds'
import { RAJAB_DAYS, gregorianOf, toArabicDigits, weekdayName } from '../lib/hijri'
import { useToday } from '../lib/hooks'
import { setFast, useAppState, type FastStatus } from '../lib/store'

const OPTIONS: { value: FastStatus; label: string }[] = [
  { value: '', label: '—' },
  { value: 'none', label: 'لم أصم' },
  { value: 'mustahab', label: 'مستحب' },
  { value: 'qada', label: 'قضاء' },
  { value: 'na', label: 'لا ينطبق' },
]

export function FastingView() {
  const fasting = useAppState((s) => s.fasting)
  const offset = useAppState((s) => s.settings.offset)
  const { today } = useToday()
  const count = Object.values(fasting).filter((f) => f.status === 'mustahab' || f.status === 'qada').length

  return (
    <div className="space-y-3 pt-4">
      <h1 className="text-center text-2xl font-semibold">جدول الصيام</h1>
      <p className="text-center text-sm text-muted">صمت {toArabicDigits(count)} يوماً من رجب</p>
      <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
        {Array.from({ length: RAJAB_DAYS }, (_, i) => i + 1).map((d) => {
          const f = fasting[d] ?? { status: '' as FastStatus, note: '' }
          const fasted = f.status === 'mustahab' || f.status === 'qada'
          return (
            <div key={d} className={`flex items-center gap-2 px-3 py-2 ${d === today ? 'bg-accent-soft' : ''}`}>
              <div className="w-14 shrink-0 text-center">
                <div className={`font-semibold ${fasted ? 'text-green' : ''}`}>{toArabicDigits(d)}</div>
                <div className="text-[11px] text-muted">{weekdayName(gregorianOf(d, offset))}</div>
              </div>
              <select
                aria-label={`حالة صيام يوم ${d}`}
                className="w-24 shrink-0 rounded-lg border border-line bg-surface px-1 py-1.5 text-sm"
                value={f.status}
                onChange={(e) => setFast(d, e.target.value as FastStatus)}
              >
                {OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
              <input
                aria-label={`ملاحظة يوم ${d}`}
                className="min-w-0 flex-1 rounded-lg border border-line bg-surface px-2 py-1.5 text-sm placeholder:text-muted/70"
                placeholder={DEFAULT_FAST_NOTES[d] ?? 'ملاحظة'}
                value={f.note}
                onChange={(e) => setFast(d, f.status, e.target.value)}
              />
            </div>
          )
        })}
      </div>
    </div>
  )
}
