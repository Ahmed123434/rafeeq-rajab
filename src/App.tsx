import { useEffect, useState, type ReactNode } from 'react'
import { DayView } from './pages/DayView'
import { MonthView } from './pages/MonthView'
import { FastingView } from './pages/FastingView'
import { LeaderboardView } from './pages/LeaderboardView'
import { SettingsView } from './pages/SettingsView'
import { LibraryView, type LibrarySection } from './pages/LibraryView'
import { KhatmaView } from './pages/KhatmaView'
import { Onboarding } from './pages/Onboarding'
import { ErrorBoundary } from './components/ErrorBoundary'
import { clampDay } from './lib/hijri'
import { useThemeSync, useToday } from './lib/hooks'
import { useAppState } from './lib/store'
import { useAccountCheck, useLeaderboardSync } from './lib/sync'

type Tab = 'day' | 'month' | 'library' | 'khatma' | 'fasting' | 'board' | 'settings'

export default function App() {
  useThemeSync()
  useLeaderboardSync()
  useAccountCheck()
  const onboarded = useAppState((s) => s.onboarded)
  const { today } = useToday()
  const [tab, setTab] = useState<Tab>('day')
  const [day, setDay] = useState<number | null>(null) // null = اليوم الحالي
  const [section, setSection] = useState<LibrarySection>('quran')

  // فتح المكتبة من أي مكان (مثل زر «اقرأ» في بند القرآن)
  useEffect(() => {
    const onOpen = (e: Event) => {
      setSection((e as CustomEvent<LibrarySection>).detail)
      setTab('library')
      window.scrollTo({ top: 0 })
    }
    const onKhatma = () => (setTab('khatma'), window.scrollTo({ top: 0 }))
    window.addEventListener('open-library', onOpen)
    window.addEventListener('open-khatma', onKhatma)
    return () => {
      window.removeEventListener('open-library', onOpen)
      window.removeEventListener('open-khatma', onKhatma)
    }
  }, [])

  if (!onboarded) return <Onboarding />

  const shownDay = day ?? clampDay(today)
  const openDay = (d: number) => {
    setDay(d === clampDay(today) ? null : d)
    setTab('day')
    window.scrollTo({ top: 0 })
  }

  return (
    <div className="mx-auto min-h-dvh max-w-lg px-4 pb-28">
      <ErrorBoundary key={tab}>
        {tab === 'day' && <DayView day={shownDay} onDay={openDay} />}
        {tab === 'month' && <MonthView onOpenDay={openDay} />}
        {tab === 'library' && <LibraryView section={section} onSection={setSection} />}
        {tab === 'khatma' && (
          <div className="space-y-3 pt-4">
            <h1 className="text-center text-2xl font-semibold">الختمة الجماعية</h1>
            <KhatmaView />
          </div>
        )}
        {tab === 'fasting' && <FastingView />}
        {tab === 'board' && <LeaderboardView />}
        {tab === 'settings' && <SettingsView />}
      </ErrorBoundary>

      <nav className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 backdrop-blur">
        <div className="mx-auto grid max-w-lg grid-cols-7">
          <NavItem active={tab === 'day'} onClick={() => openDay(clampDay(today))} label="اليوم" icon={<IconSun />} />
          <NavItem active={tab === 'month'} onClick={() => setTab('month')} label="الشهر" icon={<IconGrid />} />
          <NavItem active={tab === 'library'} onClick={() => setTab('library')} label="المكتبة" icon={<IconBook />} />
          <NavItem active={tab === 'khatma'} onClick={() => setTab('khatma')} label="الختمة" icon={<IconKhatma />} />
          <NavItem active={tab === 'fasting'} onClick={() => setTab('fasting')} label="الصيام" icon={<IconMoon />} />
          <NavItem active={tab === 'board'} onClick={() => setTab('board')} label="الترتيب" icon={<IconList />} />
          <NavItem active={tab === 'settings'} onClick={() => setTab('settings')} label="الإعدادات" icon={<IconGear />} />
        </div>
      </nav>
    </div>
  )
}

function NavItem({ active, onClick, label, icon }: { active: boolean; onClick: () => void; label: string; icon: ReactNode }) {
  return (
    <button
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className={`flex flex-col items-center gap-0.5 py-2 text-[11px] ${active ? 'text-accent' : 'text-muted'}`}
    >
      <span className="h-6 w-6">{icon}</span>
      {label}
    </button>
  )
}

const svg = (d: ReactNode) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
    {d}
  </svg>
)
const IconSun = () => svg(<><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>)
const IconGrid = () => svg(<><rect x="3" y="4" width="18" height="17" rx="3" /><path d="M3 9h18M8 2v4M16 2v4" /></>)
const IconBook = () => svg(<><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z" /><path d="M4 19V5M19 19v2H6" /></>)
const IconKhatma = () => svg(<><path d="M12 6c-2-1.5-5-2-8-1.5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5v-13c-3-.5-6 0-8 1.5z" /><path d="M12 6v13" /></>)
const IconMoon = () => svg(<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />)
const IconList = () => svg(<><path d="M8 21V11M16 21V7M12 21v-6M4 21h16" /></>)
const IconGear = () => svg(<><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></>)
