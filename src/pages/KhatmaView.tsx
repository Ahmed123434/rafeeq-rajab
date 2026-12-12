import { useCallback, useEffect, useState } from 'react'
import { Card, Sheet, buttonClass, ghostButtonClass, inputClass } from '../components/ui'
import {
  fetchAdminIds,
  fetchKhatma,
  firebaseConfigured,
  releasePart,
  reservePart,
  setPartDone,
  startKhatma,
  type Khatma,
} from '../lib/firebase'
import { toArabicDigits } from '../lib/hijri'
import { setState, useAppState } from '../lib/store'

/** صفحة بداية كل جزء في المصحف المدني (٦٠٤ صفحات) */
const JUZ_START = [1, 22, 42, 62, 82, 102, 122, 142, 162, 182, 201, 222, 242, 262, 282, 302, 322, 342, 362, 382, 402, 422, 442, 462, 482, 502, 522, 542, 562, 582]

function openJuz(n: number) {
  setState((s) => ({ ...s, quranPage: JUZ_START[n - 1] }))
  window.dispatchEvent(new CustomEvent('open-library', { detail: 'quran' }))
}

/** الختمة الجماعية: كل مستخدم يحجز جزءاً من ٣٠ ويقرؤه */
export function KhatmaView() {
  const identity = useAppState((s) => s.identity)
  const nickname = useAppState((s) => s.settings.nickname)
  const [k, setK] = useState<Khatma | null>(null)
  const [error, setError] = useState('')
  const [admin, setAdmin] = useState(false)
  const [selected, setSelected] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [newOpen, setNewOpen] = useState(false)
  const [newTitle, setNewTitle] = useState('')

  const load = useCallback(() => {
    setError('')
    fetchKhatma()
      .then(setK)
      .catch(() => setError('تعذّر تحميل الختمة — تأكد من الاتصال بالإنترنت'))
  }, [])

  useEffect(() => {
    if (!firebaseConfigured) return
    load()
    if (identity) fetchAdminIds().then((ids) => setAdmin(ids.includes(identity.profileId))).catch(() => {})
  }, [load, identity])

  const act = async (fn: () => Promise<void>, failMsg: string) => {
    setBusy(true)
    try {
      await fn()
    } catch {
      alert(failMsg)
    }
    setBusy(false)
    setSelected(null)
    load()
  }

  if (!firebaseConfigured) return <Card className="text-center">الختمة الجماعية تحتاج الاتصال بالخادم.</Card>
  if (error) return <Card className="text-center text-sm">{error}</Card>
  if (!k) return <p className="py-10 text-center text-muted">جارٍ التحميل…</p>

  const done = Object.values(k.parts).filter((p) => p.done).length
  const reserved = Object.keys(k.parts).length
  const part = selected ? k.parts[selected] : undefined
  const mine = !!part && part.by === identity?.profileId

  return (
    <div className="space-y-3">
      <Card className="space-y-2 border-gold bg-accent-soft text-center">
        <div className="text-xs text-muted">الختمة الجماعية رقم {toArabicDigits(k.round)}</div>
        <div className="font-dua text-xl font-bold text-accent">{k.title}</div>
        <div className="h-2.5 overflow-hidden rounded-full bg-surface">
          <div className="h-full rounded-full bg-gold" style={{ width: `${(done / 30) * 100}%` }} />
        </div>
        <div className="text-sm">
          قُرئ {toArabicDigits(done)} من ٣٠ جزءاً · محجوز {toArabicDigits(reserved - done)}
        </div>
        {done === 30 && <div className="font-semibold text-green">تمّت الختمة بحمد الله ✓ تقبّل الله</div>}
      </Card>

      {!identity && (
        <p className="rounded-xl bg-surface-2 p-3 text-center text-sm">للمشاركة في الختمة تحتاج حساباً في الترتيب (الإعدادات ← الانضمام للترتيب).</p>
      )}

      <div className="grid grid-cols-5 gap-2">
        {Array.from({ length: 30 }, (_, i) => i + 1).map((n) => {
          const p = k.parts[n]
          const isMine = p?.by === identity?.profileId
          const cls = p?.done
            ? 'border-green bg-green text-surface'
            : p
              ? isMine
                ? 'border-accent bg-accent text-accent-ink'
                : 'border-line bg-surface-2 text-muted'
              : 'border-line bg-surface'
          return (
            <button
              key={n}
              onClick={() => setSelected(n)}
              className={`flex aspect-square flex-col items-center justify-center rounded-xl border text-sm ${cls}`}
              aria-label={`الجزء ${n}`}
            >
              <span className="text-base font-semibold">{toArabicDigits(n)}</span>
              <span className="text-[10px] leading-3">{p?.done ? '✓' : p ? (isMine ? 'لك' : 'محجوز') : 'متاح'}</span>
            </button>
          )
        })}
      </div>
      <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-muted">
        <span>⬜ متاح</span>
        <span>🟫 محجوز</span>
        <span>🟩 قُرئ</span>
      </div>

      {admin && (
        <button className={`${ghostButtonClass} w-full`} onClick={() => setNewOpen(true)}>
          ➕ بدء ختمة جديدة (للأدمن)
        </button>
      )}

      <Sheet open={selected !== null} onClose={() => setSelected(null)} title={`الجزء ${toArabicDigits(selected ?? 0)}`}>
        {selected && (
          <div className="space-y-3">
            {!part && (
              <>
                <p className="text-sm leading-7">هذا الجزء متاح. احجزه لتقرأه ضمن الختمة {k.title ? `«${k.title}»` : ''}.</p>
                <button
                  className={`${buttonClass} w-full`}
                  disabled={busy || !identity}
                  onClick={() => act(() => reservePart(k.round, selected, identity!.profileId, nickname || 'مشارك'), 'سبقك أحد إلى هذا الجزء، أو تعذّر الاتصال')}
                >
                  احجز الجزء {toArabicDigits(selected)}
                </button>
              </>
            )}
            {part && !mine && (
              <p className="text-center leading-7">
                {part.done ? 'قرأه' : 'حجزه'} <b>{part.name}</b> {part.done ? '✓' : ''}
              </p>
            )}
            {part && mine && (
              <>
                <p className="text-center text-sm">{part.done ? 'قرأت هذا الجزء ✓ تقبّل الله' : 'هذا جزؤك — اقرأه ثم علّمه مقروءاً'}</p>
                <button className={`${ghostButtonClass} w-full`} onClick={() => openJuz(selected)}>
                  📖 افتح الجزء في المصحف (ص {toArabicDigits(JUZ_START[selected - 1])})
                </button>
                <button
                  className={`${buttonClass} w-full`}
                  disabled={busy}
                  onClick={() => act(() => setPartDone(k.round, selected, part, !part.done), 'تعذّر الحفظ — تأكد من الاتصال')}
                >
                  {part.done ? 'إلغاء علامة «قرأته»' : 'قرأته ✓'}
                </button>
                {!part.done && (
                  <button className="w-full text-sm text-muted" disabled={busy} onClick={() => act(() => releasePart(k.round, selected), 'تعذّر الإلغاء')}>
                    إلغاء الحجز
                  </button>
                )}
              </>
            )}
            {part && !mine && admin && (
              <button className="w-full text-sm text-red-500" disabled={busy} onClick={() => act(() => releasePart(k.round, selected), 'تعذّر الإلغاء')}>
                إلغاء هذا الحجز (أدمن)
              </button>
            )}
          </div>
        )}
      </Sheet>

      <Sheet open={newOpen} onClose={() => setNewOpen(false)} title="ختمة جديدة">
        <div className="space-y-3">
          <input
            className={inputClass}
            maxLength={80}
            placeholder="عنوان الإهداء، مثلاً: ختمة لروح الشهداء"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
          />
          <button
            className={`${buttonClass} w-full`}
            disabled={busy || !newTitle.trim()}
            onClick={() => {
              setNewOpen(false)
              void act(() => startKhatma(k.round + 1, newTitle.trim()), 'تعذّر بدء الختمة — هل نشرت القواعد الجديدة؟')
              setNewTitle('')
            }}
          >
            ابدأ الختمة رقم {toArabicDigits(k.round + 1)}
          </button>
          <p className="text-xs text-muted">تبقى الختمة الحالية محفوظة، وتبدأ ختمة جديدة فارغة للجميع.</p>
        </div>
      </Sheet>
    </div>
  )
}
