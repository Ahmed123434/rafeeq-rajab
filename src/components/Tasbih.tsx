import { useEffect, useRef } from 'react'
import { toArabicDigits } from '../lib/hijri'

type Props = {
  title: string
  /** نص الذكر (مثل «لا إله إلّا الله») */
  dhikr?: string
  value: number
  target: number
  onChange: (v: number) => void
  onClose: () => void
}

/** اهتزاز خفيف عند كل ٣٣، وأطول عند كل ١٠٠، ومميّز عند بلوغ الهدف (لا يدعمه آيفون) */
function buzz(n: number, target: number) {
  if (!('vibrate' in navigator)) return
  if (n === target) navigator.vibrate([80, 60, 80, 60, 160])
  else if (n % 100 === 0) navigator.vibrate([70, 50, 70])
  else if (n % 33 === 0) navigator.vibrate(45)
}

/** المسبحة: شاشة كاملة، الضغط في أي مكان يزيد العدد */
export function Tasbih({ title, dhikr, value, target, onChange, onClose }: Props) {
  // إبقاء الشاشة مضاءة أثناء التسبيح، وإغلاق بزر الرجوع (Escape)
  useEffect(() => {
    let lock: { release: () => Promise<void> } | null = null
    const nav = navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } }
    nav.wakeLock?.request('screen').then((l) => (lock = l)).catch(() => {})
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      lock?.release().catch(() => {})
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [onClose])

  // عدّاد جارٍ حتى لا تضيع النقرات السريعة جداً بين مرّتي رسم
  const count = useRef(value)
  count.current = Math.max(count.current, value)
  const tap = () => {
    const n = ++count.current
    onChange(n)
    buzz(n, target)
  }
  const undo = () => {
    count.current = Math.max(0, count.current - 1)
    onChange(count.current)
  }

  const size = 240
  const r = (size - 16) / 2
  const c = 2 * Math.PI * r
  const ratio = target > 0 ? Math.min(1, value / target) : 0
  const done = target > 0 && value >= target

  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-bg select-none" role="dialog" aria-label={`المسبحة — ${title}`}>
      <div className="flex items-center justify-between gap-2 px-4 pt-4" style={{ paddingTop: 'calc(1rem + env(safe-area-inset-top))' }}>
        <button onClick={onClose} className="rounded-xl border border-line bg-surface px-4 py-2 font-semibold">
          ✓ تم
        </button>
        <div className="min-w-0 truncate text-center font-semibold">{title}</div>
        <button
          onClick={undo}
          disabled={value <= 0}
          className="rounded-xl border border-line bg-surface px-4 py-2 font-semibold disabled:opacity-40"
          aria-label="تراجع واحد"
        >
          −١
        </button>
      </div>

      <button
        type="button"
        onPointerDown={(e) => {
          e.preventDefault()
          tap()
        }}
        onKeyDown={(e) => (e.key === ' ' || e.key === 'Enter') && (e.preventDefault(), tap())}
        className="flex flex-1 flex-col items-center justify-center gap-6 outline-none"
        style={{ touchAction: 'manipulation', WebkitTouchCallout: 'none' }}
        aria-label="اضغط للتسبيح"
      >
        {dhikr && <div className="font-dua px-6 text-center text-3xl leading-[1.8] text-accent">{dhikr}</div>}

        <div className="relative" style={{ width: size, height: size }}>
          <svg width={size} height={size} className="-rotate-90">
            <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-2)" strokeWidth={14} />
            <circle
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={done ? 'var(--gold)' : 'var(--accent)'}
              strokeWidth={14}
              strokeLinecap="round"
              strokeDasharray={c}
              strokeDashoffset={c * (1 - ratio)}
              style={{ transition: 'stroke-dashoffset .15s ease' }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <div className="text-6xl font-semibold tabular-nums">{toArabicDigits(value)}</div>
            {target > 0 && <div className="mt-1 text-muted">من {toArabicDigits(target)}</div>}
          </div>
        </div>

        <div className={`text-sm ${done ? 'font-semibold text-gold' : 'text-muted'}`}>
          {done ? 'بلغت هدفك ✓ تقبّل الله — ويمكنك الاستمرار' : 'اضغط في أي مكان من الشاشة'}
        </div>
      </button>
    </div>
  )
}
