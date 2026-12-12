import { useState } from 'react'
import { FontSizeButtons } from '../components/ReaderBar'
import { CATEGORY_TITLES, DUAS, type Dua, type DuaCategory } from '../data/duas'
import { ZIYARAT } from '../data/ziyarat'
import { MORE_DUAS } from '../data/moreDuas'
import { BOOKLET_SPECIAL } from '../data/bookletSpecial'
import { useAppState } from '../lib/store'
import { QuranView } from './QuranView'

const ALL: Dua[] = [...DUAS, ...BOOKLET_SPECIAL, ...MORE_DUAS, ...ZIYARAT]

export type LibrarySection = 'quran' | 'duas'

/** المكتبة: القرآن الكريم + الأدعية والزيارات للقراءة داخل التطبيق */
export function LibraryView({ section, onSection }: { section: LibrarySection; onSection: (s: LibrarySection) => void }) {
  const [openId, setOpenId] = useState<string | null>(null)
  const open = ALL.find((d) => d.id === openId)

  return (
    <div className="pt-4">
      {!open && (
        <div className="mb-3 grid grid-cols-2 gap-1 rounded-2xl bg-surface-2 p-1">
          {(['quran', 'duas'] as LibrarySection[]).map((s) => (
            <button
              key={s}
              onClick={() => onSection(s)}
              className={`rounded-xl py-2 text-sm font-semibold ${section === s ? 'bg-surface text-accent shadow-sm' : 'text-muted'}`}
            >
              {s === 'quran' ? 'القرآن الكريم' : 'الأدعية والزيارات'}
            </button>
          ))}
        </div>
      )}
      {section === 'quran' && <QuranView />}
      {section === 'duas' && (open ? <DuaReader dua={open} onBack={() => setOpenId(null)} /> : <DuaList onOpen={setOpenId} />)}
    </div>
  )
}

function DuaList({ onOpen }: { onOpen: (id: string) => void }) {
  const cats = Object.keys(CATEGORY_TITLES) as DuaCategory[]
  return (
    <div className="space-y-5">
      {cats.map((c) => (
        <section key={c}>
          <h2 className="mb-2 px-1 text-sm font-semibold text-muted">{CATEGORY_TITLES[c]}</h2>
          <ul className="space-y-2">
            {ALL.filter((d) => d.category === c).map((d) => (
              <li key={d.id}>
                <button
                  onClick={() => (onOpen(d.id), window.scrollTo({ top: 0 }))}
                  className="w-full rounded-2xl border border-line bg-surface px-4 py-3 text-start"
                >
                  <div className="font-dua text-lg font-bold">{d.title}</div>
                  {(d.subtitle || d.when) && (
                    <div className="text-xs leading-6 text-muted">{[d.subtitle, d.when].filter(Boolean).join(' · ')}</div>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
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
        <FontSizeButtons />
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
