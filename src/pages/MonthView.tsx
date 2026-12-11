import { Card, SectionTitle } from '../components/ui'
import { OCCASIONS } from '../data/occasions'
import { RAJAB_DAYS, toArabicDigits } from '../lib/hijri'
import { useToday } from '../lib/hooks'
import { dayProgress, fastedOn, monthStats } from '../lib/progress'
import { useAppState } from '../lib/store'

/** لون الخانة حسب نسبة الإنجاز: من سطح فاتح إلى لون التمييز */
function cellStyle(p: number) {
  if (p <= 0) return {}
  return { background: `color-mix(in oklab, var(--accent) ${15 + p * 0.7}%, var(--surface))` }
}

export function MonthView({ onOpenDay }: { onOpenDay: (d: number) => void }) {
  const s = useAppState((x) => x)
  const { today } = useToday()
  const stats = monthStats(s, today >= RAJAB_DAYS ? RAJAB_DAYS : today)
  const finished = today >= RAJAB_DAYS

  return (
    <div className="space-y-3 pt-4">
      <h1 className="text-center text-2xl font-semibold">شهر رجب {toArabicDigits(1448)}هـ</h1>

      <div className="grid grid-cols-5 gap-2">
        {Array.from({ length: RAJAB_DAYS }, (_, i) => i + 1).map((d) => {
          const p = dayProgress(d, s).percent
          const future = d > today
          return (
            <button
              key={d}
              onClick={() => onOpenDay(d)}
              style={cellStyle(p)}
              aria-label={`يوم ${d} — ${p}٪`}
              className={`relative flex aspect-square flex-col items-center justify-center rounded-xl border text-sm ${
                p === 100 ? 'border-[3px] border-gold' : 'border-line'
              } ${d === today ? 'ring-2 ring-accent ring-offset-2 ring-offset-bg' : ''} ${
                future ? 'opacity-50' : ''
              } ${p >= 60 ? 'text-accent-ink' : ''} bg-surface`}
            >
              <span className="text-base font-semibold">{toArabicDigits(d)}</span>
              {!future && <span className="text-[11px] opacity-80">{toArabicDigits(p)}٪</span>}
              {OCCASIONS[d] && <span className="absolute top-1 end-1.5 text-[10px] text-gold">✦</span>}
              {fastedOn(d, s) && <span className="absolute bottom-0.5 start-1.5 text-[10px]">☾</span>}
            </button>
          )
        })}
      </div>
      <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-muted">
        <span>✦ مناسبة</span>
        <span>☾ صيام</span>
        <span>الإطار الذهبي = إنجاز كامل</span>
      </div>

      <SectionTitle>{finished ? 'حصاد الشهر' : 'حتى الآن'}</SectionTitle>
      <Card className={finished ? 'border-gold' : ''}>
        {finished && <div className="mb-3 text-center font-semibold text-accent">تقبّل الله أعمالكم في رجب ✦</div>}
        <div className="grid grid-cols-2 gap-3 text-center">
          <Stat label="متوسط الإنجاز" value={`${toArabicDigits(stats.average)}٪`} />
          <Stat label="أيام الصيام" value={toArabicDigits(stats.fastDays)} />
          <Stat label="أيام مكتملة ١٠٠٪" value={toArabicDigits(stats.fullDays)} />
          <Stat label="أطول سلسلة كاملة" value={`${toArabicDigits(stats.bestStreak)} يوم`} />
        </div>
      </Card>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-surface-2 p-3">
      <div className="text-xl font-semibold">{value}</div>
      <div className="text-xs text-muted">{label}</div>
    </div>
  )
}
