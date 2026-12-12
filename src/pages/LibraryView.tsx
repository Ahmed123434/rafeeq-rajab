import { useMemo, useState } from 'react'
import { FontSizeButtons } from '../components/ReaderBar'
import { inputClass } from '../components/ui'
import { CATEGORY_TITLES, DUAS, type Dua, type DuaCategory } from '../data/duas'
import { ZIYARAT } from '../data/ziyarat'
import { MORE_DUAS } from '../data/moreDuas'
import { BOOKLET_SPECIAL } from '../data/bookletSpecial'
import { WIKISHIA_DUAS } from '../data/wikishiaDuas'
import { normalizeAr } from '../lib/arabic'
import { toArabicDigits } from '../lib/hijri'
import { setState, useAppState } from '../lib/store'
import { QuranView } from './QuranView'
import { KhatmaView } from './KhatmaView'

const ALL: Dua[] = [...DUAS, ...BOOKLET_SPECIAL, ...MORE_DUAS, ...WIKISHIA_DUAS, ...ZIYARAT]
// نصوص مطبّعة مسبقاً للبحث (العنوان أولاً ثم النص)
const INDEX = ALL.map((d) => ({
  id: d.id,
  head: normalizeAr([d.title, d.subtitle, d.when].filter(Boolean).join(' ')),
  body: normalizeAr(d.text),
}))

export type LibrarySection = 'quran' | 'duas' | 'khatma'

function toggleFavorite(id: string) {
  setState((s) => ({
    ...s,
    favorites: s.favorites.includes(id) ? s.favorites.filter((x) => x !== id) : [...s.favorites, id],
  }))
}

/** المكتبة: القرآن الكريم + الأدعية والزيارات للقراءة داخل التطبيق */
export function LibraryView({ section, onSection }: { section: LibrarySection; onSection: (s: LibrarySection) => void }) {
  const [openId, setOpenId] = useState<string | null>(null)
  const open = ALL.find((d) => d.id === openId)

  return (
    <div className="pt-4">
      {!open && (
        <div className="mb-3 grid grid-cols-3 gap-1 rounded-2xl bg-surface-2 p-1">
          {(['quran', 'duas', 'khatma'] as LibrarySection[]).map((s) => (
            <button
              key={s}
              onClick={() => onSection(s)}
              className={`rounded-xl py-2 text-sm font-semibold ${section === s ? 'bg-surface text-accent shadow-sm' : 'text-muted'}`}
            >
              {s === 'quran' ? 'القرآن' : s === 'duas' ? 'الأدعية' : 'الختمة'}
            </button>
          ))}
        </div>
      )}
      {section === 'quran' && <QuranView />}
      {section === 'khatma' && <KhatmaView />}
      {section === 'duas' && (open ? <DuaReader dua={open} onBack={() => setOpenId(null)} /> : <DuaList onOpen={setOpenId} />)}
    </div>
  )
}

function StarButton({ id, className = '' }: { id: string; className?: string }) {
  const fav = useAppState((s) => s.favorites.includes(id))
  return (
    <button
      onClick={() => toggleFavorite(id)}
      aria-label={fav ? 'إزالة من المفضّلة' : 'إضافة للمفضّلة'}
      aria-pressed={fav}
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xl ${fav ? 'text-gold' : 'text-muted'} ${className}`}
    >
      {fav ? '★' : '☆'}
    </button>
  )
}

function DuaItem({ d, onOpen, note }: { d: Dua; onOpen: (id: string) => void; note?: string }) {
  return (
    <li className="flex items-center gap-1 rounded-2xl border border-line bg-surface ps-4 pe-1">
      <button onClick={() => (onOpen(d.id), window.scrollTo({ top: 0 }))} className="min-w-0 flex-1 py-3 text-start">
        <div className="font-dua text-lg font-bold">{d.title}</div>
        {(d.subtitle || d.when) && (
          <div className="text-xs leading-6 text-muted">{[d.subtitle, d.when].filter(Boolean).join(' · ')}</div>
        )}
        {note && <div className="text-xs text-accent">{note}</div>}
      </button>
      <StarButton id={d.id} />
    </li>
  )
}

function DuaList({ onOpen }: { onOpen: (id: string) => void }) {
  const favorites = useAppState((s) => s.favorites)
  const [query, setQuery] = useState('')
  const q = normalizeAr(query)

  // البحث في العنوان أولاً ثم في نص الدعاء
  const results = useMemo(() => {
    if (!q) return null
    const inHead = INDEX.filter((x) => x.head.includes(q)).map((x) => x.id)
    const inBody = INDEX.filter((x) => !inHead.includes(x.id) && x.body.includes(q)).map((x) => x.id)
    return { inHead, inBody }
  }, [q])

  const byId = (id: string) => ALL.find((d) => d.id === id)!
  const cats = Object.keys(CATEGORY_TITLES) as DuaCategory[]
  const favs = favorites.map((id) => ALL.find((d) => d.id === id)).filter((d): d is Dua => !!d)

  return (
    <div className="space-y-5">
      <div className="relative">
        <input
          type="search"
          className={`${inputClass} ps-10`}
          placeholder="ابحث في الأدعية والزيارات… (مثلاً: يا من أرجوه)"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="بحث في الأدعية"
        />
        <span className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-muted">🔍</span>
      </div>

      {results ? (
        <section>
          <h2 className="mb-2 px-1 text-sm font-semibold text-muted">
            نتائج البحث ({toArabicDigits(results.inHead.length + results.inBody.length)})
          </h2>
          {results.inHead.length + results.inBody.length === 0 && (
            <p className="py-6 text-center text-sm text-muted">لا توجد نتائج — جرّب كلمة أخرى</p>
          )}
          <ul className="space-y-2">
            {results.inHead.map((id) => (
              <DuaItem key={id} d={byId(id)} onOpen={onOpen} />
            ))}
            {results.inBody.map((id) => (
              <DuaItem key={id} d={byId(id)} onOpen={onOpen} note="ورد في نص الدعاء" />
            ))}
          </ul>
        </section>
      ) : (
        <>
          {favs.length > 0 && (
            <section>
              <h2 className="mb-2 px-1 text-sm font-semibold text-gold">★ المفضّلة</h2>
              <ul className="space-y-2">
                {favs.map((d) => (
                  <DuaItem key={d.id} d={d} onOpen={onOpen} />
                ))}
              </ul>
            </section>
          )}
          {cats.map((c) => (
            <section key={c}>
              <h2 className="mb-2 px-1 text-sm font-semibold text-muted">{CATEGORY_TITLES[c]}</h2>
              <ul className="space-y-2">
                {ALL.filter((d) => d.category === c).map((d) => (
                  <DuaItem key={d.id} d={d} onOpen={onOpen} />
                ))}
              </ul>
            </section>
          ))}
        </>
      )}
    </div>
  )
}

function DuaReader({ dua, onBack }: { dua: Dua; onBack: () => void }) {
  const scale = useAppState((s) => s.settings.readerScale)
  return (
    <div style={{ ['--reader-scale' as string]: scale }}>
      <div className="sticky top-0 z-20 -mx-4 mb-3 flex items-center justify-between gap-2 border-b border-line bg-bg/95 px-4 py-2 backdrop-blur">
        <button onClick={onBack} className="rounded-lg border border-line bg-surface px-3 py-1.5 text-sm font-semibold">
          → رجوع
        </button>
        <div className="min-w-0 truncate text-center font-semibold">{dua.title}</div>
        <div className="flex items-center">
          <StarButton id={dua.id} />
          <FontSizeButtons />
        </div>
      </div>
      <article className="rounded-2xl border border-line bg-surface px-5 py-6">
        {(dua.subtitle || dua.when) && (
          <p className="mb-4 text-center text-sm leading-7 text-muted">{[dua.subtitle, dua.when].filter(Boolean).join(' · ')}</p>
        )}
        <div className="reader-dua">{dua.text}</div>
      </article>
      <p className="mt-3 text-center text-xs leading-6 text-muted">المصدر: {dua.source}</p>
    </div>
  )
}
