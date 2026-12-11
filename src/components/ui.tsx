import { useEffect, type ReactNode } from 'react'
import { toArabicDigits } from '../lib/hijri'

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-2xl border border-line bg-surface p-4 ${className}`}>{children}</section>
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return <h2 className="mb-2 mt-5 px-1 text-sm font-semibold text-muted">{children}</h2>
}

export function ProgressRing({ percent, size = 96 }: { percent: number; size?: number }) {
  const r = (size - 10) / 2
  const c = 2 * Math.PI * r
  const done = percent >= 100
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-2)" strokeWidth={8} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={done ? 'var(--gold)' : 'var(--accent)'}
          strokeWidth={8}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - Math.min(100, percent) / 100)}
          style={{ transition: 'stroke-dashoffset .4s ease' }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center text-xl font-semibold">
        {toArabicDigits(percent)}٪
      </div>
    </div>
  )
}

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    // قفل تمرير الصفحة خلفها حتى يتحرك محتوى النافذة وحده
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center sm:p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-label={title}
        className="flex max-h-[85dvh] w-full max-w-lg flex-col rounded-t-3xl border border-line bg-surface sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-line px-5 py-3">
          <h3 className="text-lg font-semibold">{title}</h3>
          <button onClick={onClose} className="rounded-full px-3 py-1 text-muted hover:bg-surface-2" aria-label="إغلاق">
            ✕
          </button>
        </div>
        <div
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-4"
          style={{ paddingBottom: 'calc(1.5rem + env(safe-area-inset-bottom))' }}
        >
          {children}
        </div>
      </div>
    </div>
  )
}

export function Checkbox({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 transition-colors ${
        checked ? 'border-green bg-green text-surface' : 'border-line bg-surface'
      }`}
    >
      {checked && (
        <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={3}>
          <path d="M4 10.5l4 4 8-9" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </button>
  )
}

export function Stepper({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const btn = 'h-8 w-8 rounded-lg border border-line bg-surface-2 text-lg leading-none active:scale-95'
  return (
    <div className="flex items-center gap-2">
      <button type="button" className={btn} onClick={() => onChange(value + 1)} aria-label="زيادة">
        +
      </button>
      <input
        inputMode="numeric"
        className="w-12 rounded-lg border border-line bg-surface py-1 text-center"
        value={value}
        onChange={(e) => {
          const n = parseInt(e.target.value.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))), 10)
          onChange(Number.isFinite(n) && n >= 0 ? n : 0)
        }}
      />
      <button type="button" className={btn} onClick={() => onChange(Math.max(0, value - 1))} aria-label="إنقاص">
        −
      </button>
    </div>
  )
}

export const inputClass = 'w-full rounded-xl border border-line bg-surface px-3 py-2 placeholder:text-muted/70 focus:outline-2 focus:outline-accent'
export const buttonClass = 'rounded-xl bg-accent px-4 py-2.5 font-semibold text-accent-ink active:scale-[.98] disabled:opacity-50'
export const ghostButtonClass = 'rounded-xl border border-line bg-surface px-4 py-2.5 font-semibold active:scale-[.98]'
