import { useEffect, useMemo, useState } from 'react'
import { DeedRow } from '../components/DeedRow'
import { RewardsCard } from '../components/RewardsCard'
import { InstallCard } from '../components/InstallPrompt'
import { Card, ProgressRing, SectionTitle, inputClass } from '../components/ui'
import { OCCASIONS, importantNights } from '../data/occasions'
import {
  RAJAB_DAYS,
  clampDay,
  daysToRamadan,
  formatGregorian,
  gregorianOf,
  isNight,
  toArabicDigits,
  weekdayName,
} from '../lib/hijri'
import { useSunTimes, useToday } from '../lib/hooks'
import { PrayerTimesCard } from '../components/PrayerTimes'
import { dayProgress, deedsFor, fastedOn } from '../lib/progress'
import { getState, setState, updateDay, useAppState } from '../lib/store'

export function firstFridayDay(offset: number) {
  for (let n = 1; n <= 7; n++) if (gregorianOf(n, offset).getDay() === 5) return n
  return 1
}

export function DayView({ day, onDay }: { day: number; onDay: (d: number) => void }) {
  const { now, today } = useToday()
  const s = useAppState((x) => x)
  const offset = s.settings.offset
  const greg = gregorianOf(day, offset)
  const progress = dayProgress(day, s)
  const { general, special, custom } = deedsFor(day, s.customDeeds, s.settings)
  const isToday = day === clampDay(today)
  const outside = today < 1 ? 'before' : today > RAJAB_DAYS ? 'after' : null

  // ليلة اليوم N تبدأ عند غروب اليوم السابق؛ فإن كنا في نهار اليوم N فقد مضت ليلته
  const sun = useSunTimes(now)
  const night = isNight(now, sun.sunset, sun.sunrise)
  const nextNight = useMemo(() => {
    return importantNights(firstFridayDay(offset))
      .filter((n) => n.day > today || (n.day === today && night))
      .sort((a, b) => a.day - b.day)[0]
  }, [offset, today, night])

  const yesterday = clampDay(today) - 1
  const showForgot = isToday && yesterday >= 1 && dayProgress(yesterday, s).percent < 100
  const ramadan = daysToRamadan(now, sun.sunset, offset)

  return (
    <div className="space-y-3">
      {/* رأس اليوم مع التنقل */}
      <div className="flex items-center justify-between gap-2 pt-2">
        <NavButton dir="prev" disabled={day <= 1} onClick={() => onDay(day - 1)} />
        <div className="text-center">
          <div className="text-2xl font-semibold">
            {toArabicDigits(day)} رجب {toArabicDigits(1448)}هـ
          </div>
          <div className="text-sm text-muted">
            {weekdayName(greg)} · {formatGregorian(greg)}
          </div>
        </div>
        <NavButton dir="next" disabled={day >= RAJAB_DAYS} onClick={() => onDay(day + 1)} />
      </div>

      {!isToday && (
        <button className="mx-auto block rounded-full bg-accent-soft px-4 py-1 text-sm text-accent" onClick={() => onDay(clampDay(today))}>
          العودة لليوم الحالي
        </button>
      )}
      {isToday && outside === 'before' && (
        <Card className="text-center text-sm">لم يبدأ شهر رجب بعد — تعرض الصفحة اليوم الأول.</Card>
      )}
      {isToday && outside === 'after' && (
        <Card className="text-center text-sm">انقضى شهر رجب — تقبّل الله أعمالكم. يمكنك مراجعة أيامك من صفحة الشهر.</Card>
      )}

      {isToday && <InstallCard />}

      {isToday && <PrayerTimesCard now={now} />}

      {isToday && (
        <button
          onClick={() => window.dispatchEvent(new Event('open-khatma'))}
          className="flex w-full items-center gap-3 rounded-2xl border border-green bg-green-soft px-4 py-3 text-start"
        >
          <span className="text-2xl">📖</span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold text-green">الختمة الجماعية</span>
            <span className="block text-xs leading-5 text-muted">شارك بحزب واحد (نحو ١٠ صفحات) لنختم القرآن معاً</span>
          </span>
          <span className="text-green">←</span>
        </button>
      )}

      {isToday && <EndedDaySummary today={clampDay(today)} />}

      {OCCASIONS[day] && (
        <div className="rounded-2xl border border-gold bg-accent-soft px-4 py-3 text-center font-semibold text-accent">
          ✦ {OCCASIONS[day]} ✦
        </div>
      )}

      {isToday && nextNight && !outside && (
        <div className="text-center text-sm text-muted">
          {nextNight.day === today
            ? `✦ الليلة هي ${nextNight.name}`
            : `باقي ${daysWord(nextNight.day - today)} على ${nextNight.name}`}
        </div>
      )}

      {showForgot && (
        <button
          onClick={() => onDay(yesterday)}
          className="w-full rounded-2xl border border-dashed border-accent px-4 py-2.5 text-accent"
        >
          نسيت أمس؟ أكمل أعمال يوم {toArabicDigits(yesterday)} رجب ←
        </button>
      )}

      <Card className="flex items-center gap-4">
        <ProgressRing percent={progress.percent} />
        <div>
          <div className="font-semibold">إنجاز اليوم</div>
          <div className="text-sm text-muted">
            {toArabicDigits(progress.done)} من {toArabicDigits(progress.total)} أعمال مكتملة
          </div>
          {progress.percent >= 100 && (
            <div className="mt-2 inline-block rounded-full bg-gold px-3 py-1 text-sm font-semibold text-accent-ink">
              أتممت أعمال اليوم ✓ تقبّل الله
            </div>
          )}
        </div>
      </Card>

      <GoalsReminder />

      {special.length > 0 && (
        <>
          <SectionTitle>أعمال خاصة بهذا اليوم</SectionTitle>
          <div className="space-y-2">
            {special.map((d) => (
              <DeedRow key={d.id} deed={d} day={day} />
            ))}
          </div>
        </>
      )}

      <SectionTitle>الأعمال اليومية</SectionTitle>
      <div className="space-y-2">
        {general.map((d) => (
          <DeedRow key={d.id} deed={d} day={day} />
        ))}
      </div>

      {custom.length > 0 && (
        <>
          <SectionTitle>أعمالي الخاصة</SectionTitle>
          <div className="space-y-2">
            {custom.map((d) => (
              <DeedRow key={d.id} deed={d} day={day} />
            ))}
          </div>
        </>
      )}

      <RewardsCard day={day} />

      <SectionTitle>يومياتي</SectionTitle>
      <textarea
        className={`${inputClass} min-h-32 leading-7`}
        placeholder="خواطر وملاحظات اليوم… (تُحفظ على جهازك فقط)"
        value={s.days[day]?.journal ?? ''}
        onChange={(e) => updateDay(day, (d) => ({ ...d, journal: e.target.value }))}
      />

      <div className="mt-4 rounded-2xl bg-surface-2 px-4 py-3 text-center text-sm">
        {ramadan > 0 ? (
          <>
            باقي تقريباً <b>{toArabicDigits(ramadan)}</b> يوماً على شهر رمضان المبارك
            <div className="text-xs text-muted">تقديري — الموعد الفعلي حسب ثبوت الهلال</div>
          </>
        ) : (
          'بلّغنا الله شهر رمضان'
        )}
      </div>
    </div>
  )
}

/** تمييز العدد: يوم واحد، يومان، ٣–١٠ أيام، ١١+ يوماً */
function daysWord(n: number) {
  if (n === 1) return 'يوم واحد'
  if (n === 2) return 'يومان'
  return `${toArabicDigits(n)} ${n <= 10 ? 'أيام' : 'يوماً'}`
}

function NavButton({ dir, disabled, onClick }: { dir: 'prev' | 'next'; disabled: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-label={dir === 'prev' ? 'اليوم السابق' : 'اليوم التالي'}
      className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-surface disabled:opacity-30"
    >
      {/* في RTL: السابق يمين (سهم لليمين)، التالي يسار */}
      <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2.2}>
        <path d={dir === 'prev' ? 'M8 5l5 5-5 5' : 'M12 5l-5 5 5 5'} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  )
}

/** بطاقة ملخص اليوم المنتهي عند فتح التطبيق في يوم جديد */
function EndedDaySummary({ today }: { today: number }) {
  const lastSeen = useAppState((s) => s.lastSeenDay)
  // أول استخدام: لا ملخص، فقط نسجّل اليوم
  const [show] = useState(lastSeen > 0 && lastSeen < today && today > 1)
  useEffect(() => {
    if (!show && lastSeen !== today) setState((s) => ({ ...s, lastSeenDay: today }))
  }, [show, lastSeen, today])
  if (!show || lastSeen >= today) return null
  const prev = today - 1
  const s = getState()
  const p = dayProgress(prev, s)
  const dismiss = () => setState((x) => ({ ...x, lastSeenDay: today }))
  return (
    <Card className="border-gold">
      <div className="mb-1 font-semibold">ملخص يوم {toArabicDigits(prev)} رجب</div>
      <div className="text-sm leading-7 text-muted">
        نسبة الإنجاز {toArabicDigits(p.percent)}٪ · {toArabicDigits(p.done)} من {toArabicDigits(p.total)} أعمال ·{' '}
        {fastedOn(prev, s) ? 'كنت صائماً ✓' : 'بدون صيام'}
      </div>
      <button onClick={dismiss} className="mt-2 text-sm text-accent">
        حسناً، لنبدأ يوماً جديداً
      </button>
    </Card>
  )
}

function GoalsReminder() {
  const goals = useAppState((s) => s.goals)
  const items = [...goals.goals.filter(Boolean), ...goals.habits.filter((h) => h.text).map((h) => `ترك: ${h.text}`)]
  if (!items.length) return null
  const pick = items[new Date().getDate() % items.length]
  return <div className="px-1 text-center text-sm text-muted">تذكير بهدفك: {pick}</div>
}
