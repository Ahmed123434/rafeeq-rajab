import { useCallback, useState } from 'react'
import type { Deed } from '../data/deeds'
import { CONTENT } from '../data/content'
import { setFast, updateDay, useAppState, type FastStatus } from '../lib/store'
import { Checkbox, Sheet, Stepper, inputClass } from './ui'
import { Tasbih } from './Tasbih'
import { toArabicDigits } from '../lib/hijri'
import { counterTarget, qadaDone } from '../lib/progress'

const FAST_OPTIONS: { value: FastStatus; label: string }[] = [
  { value: 'mustahab', label: 'صمت (مستحب)' },
  { value: 'qada', label: 'صمت قضاءً' },
  { value: 'none', label: 'لم أصم' },
]

export function DeedRow({ deed, day }: { deed: Deed; day: number }) {
  const value = useAppState((s) => s.days[day]?.values[deed.id])
  const note = useAppState((s) => s.days[day]?.notes[deed.id] ?? '')
  const fastStatus = useAppState((s) => s.fasting[day]?.status ?? '')
  const settings = useAppState((s) => s.settings)
  const qadaTotal = useAppState((s) => (deed.id === 'qada' ? qadaDone(s) : 0))
  const qadaOwed = settings.qadaOwed
  const [info, setInfo] = useState(false)
  const [tasbih, setTasbih] = useState(false)
  const closeTasbih = useCallback(() => setTasbih(false), [])

  const setValue = (v: boolean | boolean[] | number) =>
    updateDay(day, (d) => ({ ...d, values: { ...d.values, [deed.id]: v } }))
  const setNote = (v: string) => updateDay(day, (d) => ({ ...d, notes: { ...d.notes, [deed.id]: v } }))

  const k = deed.kind
  const target = k.type === 'counter' ? counterTarget(k, settings) : 0
  const checked =
    k.type === 'check'
      ? value === true
      : k.type === 'fast'
        ? fastStatus === 'mustahab' || fastStatus === 'qada'
        : false
  const content = CONTENT[deed.id.replace(/^custom:.*/, '')]
  const isCustom = deed.id.startsWith('custom:')

  return (
    <div
      className={`rounded-2xl border p-3 transition-colors ${
        deed.featured ? 'border-gold bg-accent-soft' : 'border-line bg-surface'
      }`}
    >
      <div className="flex items-start gap-3">
        {k.type === 'check' && <Checkbox checked={checked} onChange={(v) => setValue(v)} label={deed.title} />}
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className={`font-semibold leading-7 ${checked ? 'text-green' : ''}`}>
              {deed.featured && <span className="ms-0 me-1 text-gold">★</span>}
              {deed.title}
            </div>
            {!isCustom && (
              <button
                type="button"
                onClick={() => setInfo(true)}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-line text-sm text-muted"
                aria-label={`عن ${deed.title}`}
              >
                ؟
              </button>
            )}
          </div>
          {deed.hint && <div className="text-sm leading-6 text-muted">{deed.hint}</div>}
        </div>
      </div>

      {k.type === 'multi' && (
        <div className="mt-3 flex flex-wrap gap-2">
          {k.parts.map((p, i) => {
            const arr = Array.isArray(value) ? value : []
            const on = !!arr[i]
            return (
              <button
                key={p}
                type="button"
                aria-pressed={on}
                onClick={() => {
                  const next = k.parts.map((_, j) => !!arr[j])
                  next[i] = !on
                  setValue(next)
                }}
                className={`rounded-full border px-3.5 py-1.5 text-sm transition-colors ${
                  on ? 'border-green bg-green text-surface' : 'border-line bg-surface-2'
                }`}
              >
                {on ? '✓ ' : ''}
                {p}
              </button>
            )
          })}
        </div>
      )}

      {k.type === 'counter' && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <Stepper value={typeof value === 'number' ? value : 0} onChange={setValue} />
          {target >= 30 && (
            <>
              <button
                type="button"
                onClick={() => setValue((typeof value === 'number' ? value : 0) + 10)}
                className="h-8 rounded-lg border border-line bg-surface-2 px-3 text-sm font-semibold active:scale-95"
              >
                +١٠
              </button>
              <button
                type="button"
                onClick={() => setTasbih(true)}
                className="h-8 rounded-lg bg-accent px-3 text-sm font-semibold text-accent-ink active:scale-95"
              >
                📿 المسبحة
              </button>
            </>
          )}
          {deed.id === 'quran' && (
            <button
              type="button"
              onClick={() => window.dispatchEvent(new CustomEvent('open-library', { detail: 'quran' }))}
              className="rounded-lg bg-accent px-3 py-1.5 text-sm font-semibold text-accent-ink"
            >
              📖 اقرأ
            </button>
          )}
          <span className="text-sm text-muted">
            الهدف: {toArabicDigits(target)} {k.unit}
          </span>
        </div>
      )}
      {deed.id === 'qada' && qadaOwed > 0 && (
        <div className="mt-2 text-sm text-muted">
          تبقّى عليك: <b className="text-ink">{toArabicDigits(Math.max(0, qadaOwed - qadaTotal))}</b> صلاة من أصل{' '}
          {toArabicDigits(qadaOwed)}
        </div>
      )}

      {k.type === 'fast' && (
        <div className="mt-3 grid grid-cols-3 gap-2">
          {FAST_OPTIONS.map((o) => (
            <button
              key={o.value}
              type="button"
              aria-pressed={fastStatus === o.value}
              onClick={() => setFast(day, fastStatus === o.value ? '' : o.value)}
              className={`rounded-xl border px-2 py-2 text-sm ${
                fastStatus === o.value
                  ? o.value === 'none'
                    ? 'border-muted bg-surface-2'
                    : 'border-green bg-green text-surface'
                  : 'border-line bg-surface-2'
              }`}
            >
              {o.label}
            </button>
          ))}
        </div>
      )}

      {deed.select && checked && (
        <select
          className={`${inputClass} mt-3 text-sm`}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          aria-label={deed.select.placeholder}
        >
          <option value="">{deed.select.placeholder}</option>
          {deed.select.options.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      )}
      {deed.note && (checked || note) && (
        <input
          className={`${inputClass} mt-3 text-sm`}
          placeholder={deed.note.placeholder}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      )}

      {tasbih && k.type === 'counter' && (
        <Tasbih
          title={deed.title}
          dhikr={deed.hint?.replace(/[«»]/g, '')}
          value={typeof value === 'number' ? value : 0}
          target={target}
          onChange={setValue}
          onClose={closeTasbih}
        />
      )}

      <Sheet open={info} onClose={() => setInfo(false)} title={deed.title}>
        {content?.dua || content?.about || content?.rewards?.length ? (
          <div className="space-y-4">
            {content.about && <p className="leading-8">{content.about}</p>}
            {content.dua && <div className="dua rounded-2xl bg-surface-2 p-4">{content.dua}</div>}
            {content.rewards?.map((r, i) => (
              <figure key={i} className="rounded-2xl border border-line p-4">
                <blockquote className="dua text-lg">{r.text}</blockquote>
                <figcaption className="mt-2 text-sm text-muted">{r.source}</figcaption>
              </figure>
            ))}
          </div>
        ) : (
          <p className="py-6 text-center text-muted">النص قريباً إن شاء الله</p>
        )}
      </Sheet>
    </div>
  )
}
