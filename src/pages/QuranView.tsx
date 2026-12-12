import { Fragment, useEffect, useState } from 'react'
import { FontSizeButtons } from '../components/ReaderBar'
import { Sheet, buttonClass, inputClass } from '../components/ui'
import { clampDay, toArabicDigits } from '../lib/hijri'
import { useToday } from '../lib/hooks'
import { QURAN_PAGES, loadPage, loadSurahs, splitBasmala, type Ayah, type Surah } from '../lib/quran'
import { setState, useAppState } from '../lib/store'
import { normalizeAr } from '../lib/arabic'

export function QuranView() {
  const page = useAppState((s) => s.quranPage)
  const scale = useAppState((s) => s.settings.readerScale)
  const { today } = useToday()
  const day = clampDay(today)
  // نختار المرجع المخزَّن كما هو (بدون [] جديدة في كل مرة) لتجنّب حلقة إعادة رسم لا نهائية
  const readTodayRaw = useAppState((s) => s.quranRead[day])
  const readToday = readTodayRaw ?? []
  const [ayahs, setAyahs] = useState<Ayah[] | null>(null)
  const [error, setError] = useState(false)
  const [surahs, setSurahs] = useState<Surah[]>([])
  const [index, setIndex] = useState(false)
  const [surahQuery, setSurahQuery] = useState('')
  const sq = normalizeAr(surahQuery).replace(/^سوره\s*/, '')
  const shownSurahs = sq
    ? surahs.filter((s) => normalizeAr(s.name).includes(sq) || String(s.number) === sq.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))))
    : surahs

  const go = (p: number) => {
    setState((s) => ({ ...s, quranPage: Math.min(QURAN_PAGES, Math.max(1, p)) }))
    window.scrollTo({ top: 0 })
  }

  useEffect(() => {
    let alive = true
    setAyahs(null)
    setError(false)
    loadPage(page)
      .then((a) => alive && setAyahs(a))
      .catch(() => alive && setError(true))
    return () => {
      alive = false
    }
  }, [page])

  useEffect(() => {
    loadSurahs().then(setSurahs).catch(() => {})
  }, [])

  const counted = readToday.includes(page)
  // «قرأت هذه الصفحة»: تُضاف للورد اليومي مرة واحدة، ثم ننتقل للصفحة التالية
  const markRead = () => {
    if (!counted) {
      setState((s) => {
        const log = s.days[day] ?? { values: {}, notes: {}, journal: '' }
        const n = typeof log.values.quran === 'number' ? log.values.quran : 0
        return {
          ...s,
          quranRead: { ...s.quranRead, [day]: [...(s.quranRead[day] ?? []), page] },
          days: { ...s.days, [day]: { ...log, values: { ...log.values, quran: n + 1 } } },
        }
      })
    }
    if (page < QURAN_PAGES) go(page + 1)
  }

  const first = ayahs?.[0]
  const surahNames = ayahs ? [...new Set(ayahs.map((a) => a.surah.name))] : []

  return (
    <div className="pt-3" style={{ ['--reader-scale' as string]: scale }}>
      <div className="sticky top-0 z-20 -mx-4 mb-3 flex items-center justify-between gap-2 border-b border-line bg-bg/95 px-4 py-2 backdrop-blur">
        <button onClick={() => setIndex(true)} className="rounded-lg border border-line bg-surface px-3 py-1.5 text-sm font-semibold">
          ☰ السور
        </button>
        <div className="min-w-0 truncate text-center text-sm">
          <div className="truncate font-semibold">{surahNames.join(' · ') || '…'}</div>
          <div className="text-xs text-muted">
            صفحة {toArabicDigits(page)} {first ? `· الجزء ${toArabicDigits(first.juz)}` : ''}
          </div>
        </div>
        <FontSizeButtons />
      </div>

      <article className="rounded-2xl border border-line bg-surface px-4 py-5">
        {error && (
          <div className="py-10 text-center leading-8 text-muted">
            تعذّر تحميل الصفحة — تحتاج اتصالاً بالإنترنت أول مرة تفتح فيها أي صفحة، ثم تبقى محفوظة.
            <button className="mt-3 block w-full text-accent" onClick={() => go(page)}>
              إعادة المحاولة
            </button>
          </div>
        )}
        {!ayahs && !error && <div className="py-16 text-center text-muted">جارٍ التحميل…</div>}
        {ayahs && (
          <div className="reader-quran" dir="rtl">
            {ayahs.map((a) => {
              const { basmala, text } = splitBasmala(a)
              return (
                <Fragment key={a.number}>
                  {a.numberInSurah === 1 && (
                    <span className="my-3 block rounded-xl border border-gold bg-accent-soft py-1 text-center text-[0.8em] text-accent">
                      {a.surah.name}
                    </span>
                  )}
                  {basmala && <span className="block text-center">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</span>}
                  {text} <span className="ayah-num">﴿{toArabicDigits(a.numberInSurah)}﴾</span>{' '}
                </Fragment>
              )
            })}
          </div>
        )}
      </article>

      <div className="mt-4 space-y-3">
        <button className={`${buttonClass} w-full`} onClick={markRead} disabled={!ayahs}>
          {counted ? 'محسوبة في وردك ✓ — الصفحة التالية ←' : 'قرأت هذه الصفحة ✓ (تُضاف لوردك اليوم)'}
        </button>
        <div className="flex items-center justify-between gap-2">
          <button className="rounded-xl border border-line bg-surface px-4 py-2" onClick={() => go(page - 1)} disabled={page <= 1}>
            → السابقة
          </button>
          <span className="text-sm text-muted">قرأت اليوم {toArabicDigits(readToday.length)} صفحة</span>
          <button className="rounded-xl border border-line bg-surface px-4 py-2" onClick={() => go(page + 1)} disabled={page >= QURAN_PAGES}>
            التالية ←
          </button>
        </div>
        <p className="text-center text-xs text-muted">النص: الرسم العثماني — alquran.cloud</p>
      </div>

      <Sheet open={index} onClose={() => setIndex(false)} title="فهرس السور">
        <PageJump onGo={(p) => (go(p), setIndex(false))} />
        <input
          type="search"
          className={`${inputClass} mb-2`}
          placeholder="ابحث عن سورة بالاسم أو الرقم…"
          value={surahQuery}
          onChange={(e) => setSurahQuery(e.target.value)}
          aria-label="بحث عن سورة"
        />
        {!surahs.length && <p className="py-6 text-center text-muted">جارٍ تحميل الفهرس…</p>}
        <ul className="divide-y divide-line">
          {shownSurahs.map((s) => (
            <li key={s.number}>
              <button
                className="flex w-full items-center justify-between gap-3 py-2.5 text-start"
                onClick={() => (go(s.startPage), setIndex(false))}
              >
                <span>
                  <span className="me-2 inline-block w-8 text-center text-sm text-muted">{toArabicDigits(s.number)}</span>
                  <span className="font-dua text-lg">{s.name}</span>
                </span>
                <span className="text-xs text-muted">ص {toArabicDigits(s.startPage)}</span>
              </button>
            </li>
          ))}
        </ul>
      </Sheet>
    </div>
  )
}

function PageJump({ onGo }: { onGo: (p: number) => void }) {
  const [v, setV] = useState('')
  const n = parseInt(v.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))), 10)
  const ok = Number.isFinite(n) && n >= 1 && n <= QURAN_PAGES
  return (
    <div className="mb-3 flex gap-2">
      <input
        inputMode="numeric"
        className={inputClass}
        placeholder={`انتقل لصفحة (١–${toArabicDigits(QURAN_PAGES)})`}
        value={v}
        onChange={(e) => setV(e.target.value)}
      />
      <button className={buttonClass} disabled={!ok} onClick={() => onGo(n)}>
        انتقال
      </button>
    </div>
  )
}
