import { useState, type ReactNode } from 'react'
import { GoalsEditor } from '../components/GoalsEditor'
import { InstallButton } from '../components/InstallPrompt'
import { LocationPicker } from '../components/PrayerTimes'
import { RecoverForm, RecoveryCodeBox } from '../components/Recovery'
import { Card, SectionTitle, Sheet, buttonClass, ghostButtonClass, inputClass } from '../components/ui'
import { createIdentity, deleteAccount, firebaseConfigured } from '../lib/firebase'
import { RAJAB_DAYS, formatGregorian, gregorianOf, toArabicDigits } from '../lib/hijri'
import { getState, replaceState, setState, updateSettings, useAppState, type AppState, type CustomDeed, type ThemeMode } from '../lib/store'

export function SettingsView() {
  const s = useAppState((x) => x)
  const st = s.settings
  const [sheet, setSheet] = useState<'goals' | 'code' | 'recover' | 'custom' | 'location' | null>(null)

  return (
    <div className="space-y-2 pt-4">
      <h1 className="text-center text-2xl font-semibold">الإعدادات</h1>

      <InstallButton />

      <SectionTitle>الحساب</SectionTitle>
      <Card className="space-y-3">
        <Row label="الاسم المستعار">
          <input className={`${inputClass} w-44`} maxLength={24} value={st.nickname} onChange={(e) => updateSettings({ nickname: e.target.value })} />
        </Row>
        {s.identity && (
          <div className="flex items-center justify-between gap-2 text-xs text-muted">
            <span>
              معرّف ملفي: <span dir="ltr" className="font-mono">{s.identity.profileId}</span>
            </span>
            <button className="text-accent" onClick={() => navigator.clipboard?.writeText(s.identity!.profileId)}>
              نسخ
            </button>
          </div>
        )}
        {firebaseConfigured && (
          <div className="flex flex-wrap gap-2">
            {s.identity ? (
              <button className={ghostButtonClass} onClick={() => setSheet('code')}>
                عرض رمز الاسترجاع
              </button>
            ) : (
              <CreateIdentityButton />
            )}
            <button className={ghostButtonClass} onClick={() => setSheet('recover')}>
              استرجاع تقدمي السابق
            </button>
          </div>
        )}
      </Card>

      <SectionTitle>الوقت والتاريخ</SectionTitle>
      <Card className="space-y-3">
        <Row label="مدينتي (لأوقات الصلاة والمغرب الحقيقي)">
          <button className={`${ghostButtonClass} px-3 py-2 text-sm`} onClick={() => setSheet('location')}>
            {st.location ? `📍 ${st.location.name}` : 'تحديد'}
          </button>
        </Row>
        {st.location && <p className="text-xs leading-6 text-green">يبدأ اليوم الهجري عند المغرب الحقيقي لمدينتك، فالوقتان التاليان لا يُستخدمان.</p>}
        <Row label="بداية اليوم الهجري (الغروب تقريباً)">
          <input type="time" className={`${inputClass} w-32`} value={st.sunset} onChange={(e) => updateSettings({ sunset: e.target.value })} />
        </Row>
        <p className="text-xs leading-6 text-muted">
          وقت تقريبي ثابت تختاره أنت، وليس حساباً فلكياً دقيقاً للمغرب. بعده يُعتبر اليوم التالي من رجب قد بدأ.
        </p>
        <Row label="نهاية الليل (الشروق تقريباً) — للثيم">
          <input type="time" className={`${inputClass} w-32`} value={st.sunrise} onChange={(e) => updateSettings({ sunrise: e.target.value })} />
        </Row>
        <div>
          <div className="mb-2">تعديل بداية رجب</div>
          <div className="grid grid-cols-3 gap-2">
            {[
              { v: -1, l: 'تقديم يوم' },
              { v: 0, l: 'الحساب الفلكي' },
              { v: 1, l: 'تأخير يوم' },
            ].map((o) => (
              <button
                key={o.v}
                onClick={() => updateSettings({ offset: o.v })}
                className={`rounded-xl border py-2 text-sm ${st.offset === o.v ? 'border-accent bg-accent-soft text-accent' : 'border-line'}`}
              >
                {o.l}
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs text-muted">
            أول رجب حالياً: {formatGregorian(gregorianOf(1, st.offset))} — وآخره {formatGregorian(gregorianOf(RAJAB_DAYS, st.offset))}
          </p>
        </div>
      </Card>

      <SectionTitle>المظهر</SectionTitle>
      <Card>
        <div className="grid grid-cols-3 gap-2">
          {([
            ['auto', 'تلقائي (حسب الوقت)'],
            ['light', 'فاتح دائماً'],
            ['dark', 'داكن دائماً'],
          ] as [ThemeMode, string][]).map(([v, l]) => (
            <button
              key={v}
              onClick={() => updateSettings({ theme: v })}
              className={`rounded-xl border px-1 py-2 text-sm ${st.theme === v ? 'border-accent bg-accent-soft text-accent' : 'border-line'}`}
            >
              {l}
            </button>
          ))}
        </div>
      </Card>


      <SectionTitle>أعمالي</SectionTitle>
      <Card className="space-y-3">
        <Row label="هدفي اليومي من القرآن (صفحات)">
          <input
            type="number"
            min={1}
            className={`${inputClass} w-24 text-center`}
            value={st.quranTarget}
            onChange={(e) => updateSettings({ quranTarget: Math.max(1, Number(e.target.value) || 1) })}
          />
        </Row>
        <NumberRow label="هدف التهليل اليومي (مرة)" value={st.tahlilTarget} min={1} onChange={(v) => updateSettings({ tahlilTarget: v })} />
        <NumberRow label="هدف الصلاة على محمد وآله (مرة)" value={st.salawatTarget} min={1} onChange={(v) => updateSettings({ salawatTarget: v })} />
        <div className="rounded-xl border border-line p-3">
          <label className="flex items-center justify-between gap-3">
            <span>
              <span className="block text-sm font-semibold">الصلوات الفائتة (القضاء)</span>
              <span className="block text-xs text-muted">{st.qadaEnabled ? 'مفعّل — يظهر في أعمال اليوم' : 'متوقف — لا يظهر في أعمال اليوم'}</span>
            </span>
            <input
              type="checkbox"
              role="switch"
              className="h-6 w-6 accent-[var(--accent)]"
              checked={st.qadaEnabled}
              onChange={(e) =>
                updateSettings({
                  qadaEnabled: e.target.checked,
                  // من أخفاه سابقاً بجعل الهدف ٠: نعيد هدفاً افتراضياً عند التفعيل
                  ...(e.target.checked && st.qadaTarget <= 0 ? { qadaTarget: 5 } : {}),
                })
              }
              aria-label="تفعيل بند الصلوات الفائتة"
            />
          </label>
          {st.qadaEnabled && (
            <div className="mt-3 space-y-3 border-t border-line pt-3">
              <NumberRow
                label="هدف القضاء اليومي (صلاة)"
                value={Math.max(1, st.qadaTarget)}
                min={1}
                onChange={(v) => updateSettings({ qadaTarget: v })}
              />
              <NumberRow
                label="مجموع الصلوات الفائتة عليّ (اختياري)"
                value={st.qadaOwed}
                min={0}
                onChange={(v) => updateSettings({ qadaOwed: v })}
              />
            </div>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <button className={ghostButtonClass} onClick={() => setSheet('goals')}>
            أهدافي الشخصية
          </button>
          <button className={ghostButtonClass} onClick={() => setSheet('custom')}>
            أعمال مخصصة ({toArabicDigits(s.customDeeds.length)})
          </button>
        </div>
      </Card>

      <SectionTitle>النسخ الاحتياطي</SectionTitle>
      <Card className="space-y-2">
        <button className={`${ghostButtonClass} w-full`} onClick={exportText}>
          تصدير اليوميات والأهداف (ملف نصي)
        </button>
        <button className={`${ghostButtonClass} w-full`} onClick={exportBackup}>
          نسخة احتياطية كاملة (لنقلها لجهاز آخر)
        </button>
        <label className={`${ghostButtonClass} block w-full cursor-pointer text-center`}>
          استيراد نسخة احتياطية
          <input type="file" accept="application/json,.json" className="hidden" onChange={importBackup} />
        </label>
      </Card>

      <SectionTitle>حذف الحساب</SectionTitle>
      <Card className="space-y-2">
        <p className="text-sm leading-7 text-muted">
          يحذف اسمك ونسبك من الترتيب ورمز الاسترجاع، ثم يمسح كل بيانات التطبيق من هذا الجهاز (الأعمال واليوميات والأهداف). لا يمكن التراجع.
        </p>
        <button className="w-full rounded-xl border border-red-500 px-4 py-2.5 font-semibold text-red-500" onClick={removeAccount}>
          حذف حسابي نهائياً
        </button>
      </Card>

      <p className="py-4 text-center text-xs text-muted">رفيق رجب · بياناتك الشخصية على جهازك فقط</p>

      <LocationPicker open={sheet === 'location'} onClose={() => setSheet(null)} />
      <Sheet open={sheet === 'goals'} onClose={() => setSheet(null)} title="أهدافي في رجب">
        <GoalsEditor />
      </Sheet>
      <Sheet open={sheet === 'code'} onClose={() => setSheet(null)} title="رمز الاسترجاع">
        {s.identity && <RecoveryCodeBox code={s.identity.recoveryCode} />}
      </Sheet>
      <Sheet open={sheet === 'recover'} onClose={() => setSheet(null)} title="استرجاع">
        <p className="mb-3 text-xs text-accent">تنبيه: سيُستبدل ملف الترتيب الحالي على هذا الجهاز بالملف المرتبط بالرمز.</p>
        <RecoverForm onDone={() => setSheet(null)} />
      </Sheet>
      <Sheet open={sheet === 'custom'} onClose={() => setSheet(null)} title="أعمال مخصصة">
        <CustomDeedsEditor />
      </Sheet>
    </div>
  )
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex items-center justify-between gap-3">
      <span className="text-sm">{label}</span>
      {children}
    </label>
  )
}

function NumberRow({ label, value, min, onChange }: { label: string; value: number; min: number; onChange: (v: number) => void }) {
  return (
    <Row label={label}>
      <input
        type="number"
        inputMode="numeric"
        min={min}
        className={`${inputClass} w-24 text-center`}
        value={value}
        onChange={(e) => onChange(Math.max(min, Math.floor(Number(e.target.value)) || min))}
      />
    </Row>
  )
}

function CreateIdentityButton() {
  const [busy, setBusy] = useState(false)
  return (
    <button
      className={ghostButtonClass}
      disabled={busy}
      onClick={async () => {
        setBusy(true)
        try {
          const id = await createIdentity(getState().settings.nickname)
          setState((s) => ({ ...s, identity: id }))
        } catch {
          alert('تعذّر الاتصال — حاول لاحقاً')
        }
        setBusy(false)
      }}
    >
      {busy ? 'لحظة…' : 'الانضمام للترتيب وإنشاء رمز استرجاع'}
    </button>
  )
}

function CustomDeedsEditor() {
  const customs = useAppState((s) => s.customDeeds)
  const [title, setTitle] = useState('')
  const [type, setType] = useState<CustomDeed['type']>('check')
  const [target, setTarget] = useState(1)
  const [allDays, setAllDays] = useState(true)
  const [days, setDays] = useState<number[]>([])

  const add = () => {
    if (!title.trim()) return
    const deed: CustomDeed = {
      id: crypto.randomUUID().slice(0, 8),
      title: title.trim(),
      type,
      target: type === 'counter' ? target : 1,
      days: allDays ? 'all' : [...days].sort((a, b) => a - b),
    }
    setState((s) => ({ ...s, customDeeds: [...s.customDeeds, deed] }))
    setTitle('')
    setDays([])
  }

  return (
    <div className="space-y-4">
      {customs.length > 0 && (
        <ul className="space-y-2">
          {customs.map((c) => (
            <li key={c.id} className="flex items-center justify-between gap-2 rounded-xl bg-surface-2 px-3 py-2 text-sm">
              <span>
                {c.title}
                <span className="block text-xs text-muted">
                  {c.type === 'check' ? 'خانة اختيار' : `عدّاد (الهدف ${toArabicDigits(c.target)})`} ·{' '}
                  {c.days === 'all' ? 'كل يوم' : `أيام: ${c.days.map(toArabicDigits).join('، ')}`}
                </span>
              </span>
              <button
                className="text-muted"
                aria-label={`حذف ${c.title}`}
                onClick={() => setState((s) => ({ ...s, customDeeds: s.customDeeds.filter((x) => x.id !== c.id) }))}
              >
                حذف
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="space-y-3 rounded-2xl border border-line p-3">
        <input className={inputClass} placeholder="نص العمل، مثلاً: قراءة دعاء الصباح" value={title} onChange={(e) => setTitle(e.target.value)} />
        <div className="grid grid-cols-2 gap-2">
          {(['check', 'counter'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setType(t)}
              className={`rounded-xl border py-2 text-sm ${type === t ? 'border-accent bg-accent-soft text-accent' : 'border-line'}`}
            >
              {t === 'check' ? 'خانة اختيار' : 'عدّاد'}
            </button>
          ))}
        </div>
        {type === 'counter' && (
          <label className="flex items-center justify-between text-sm">
            الهدف اليومي
            <input type="number" min={1} className={`${inputClass} w-24 text-center`} value={target} onChange={(e) => setTarget(Math.max(1, Number(e.target.value) || 1))} />
          </label>
        )}
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={allDays} onChange={(e) => setAllDays(e.target.checked)} className="h-5 w-5 accent-[var(--accent)]" />
          يظهر كل يوم
        </label>
        {!allDays && (
          <div className="grid grid-cols-6 gap-1.5">
            {Array.from({ length: RAJAB_DAYS }, (_, i) => i + 1).map((d) => (
              <button
                key={d}
                onClick={() => setDays((x) => (x.includes(d) ? x.filter((y) => y !== d) : [...x, d]))}
                className={`rounded-lg border py-1.5 text-sm ${days.includes(d) ? 'border-accent bg-accent text-accent-ink' : 'border-line'}`}
              >
                {toArabicDigits(d)}
              </button>
            ))}
          </div>
        )}
        <button className={`${buttonClass} w-full`} disabled={!title.trim() || (!allDays && !days.length)} onClick={add}>
          إضافة
        </button>
      </div>
      <p className="text-xs text-muted">الأعمال المخصصة على جهازك فقط وتُحسب ضمن نسبة إنجازك.</p>
    </div>
  )
}

async function removeAccount() {
  if (!confirm('هل تريد حذف حسابك نهائياً؟ سيُحذف اسمك من الترتيب، وتُمسح كل بياناتك من هذا الجهاز.')) return
  if (!confirm('تأكيد أخير: لا يمكن استرجاع أي شيء بعد الحذف. متابعة؟')) return
  const { identity } = getState()
  if (identity && firebaseConfigured) {
    try {
      await deleteAccount(identity)
    } catch {
      alert('تعذّر حذف بياناتك من الخادم — تأكد من الاتصال بالإنترنت وحاول مرة أخرى.')
      return
    }
  }
  try {
    localStorage.clear()
  } catch {
    // لا بأس
  }
  location.reload()
}

function download(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function exportText() {
  const s = getState()
  const lines = ['رفيق رجب — يومياتي وأهدافي', '']
  const goals = s.goals.goals.filter(Boolean)
  if (goals.length) lines.push('أهداف أسعى إليها في رجب:', ...goals.map((g) => `• ${g}`), '')
  const habits = s.goals.habits.filter((h) => h.text)
  if (habits.length) lines.push('عادات أتركها:', ...habits.map((h) => `• ${h.text}${h.start ? ` (أبدأ: ${h.start})` : ''}`), '')
  lines.push('اليوميات:')
  for (let d = 1; d <= RAJAB_DAYS; d++) {
    const j = s.days[d]?.journal?.trim()
    if (j) lines.push('', `— ${d} رجب (${formatGregorian(gregorianOf(d, s.settings.offset))}):`, j)
  }
  download('rajab-journal.txt', lines.join('\n'), 'text/plain;charset=utf-8')
}

function exportBackup() {
  download('rafeeq-rajab-backup.json', JSON.stringify(getState(), null, 2), 'application/json')
}

function importBackup(e: React.ChangeEvent<HTMLInputElement>) {
  const file = e.target.files?.[0]
  e.target.value = ''
  if (!file) return
  file.text().then((txt) => {
    try {
      const data = JSON.parse(txt) as AppState
      if (!data || typeof data !== 'object' || !('days' in data)) throw new Error()
      if (!confirm('سيستبدل هذا كل بيانات التطبيق على هذا الجهاز بمحتوى الملف. متابعة؟')) return
      replaceState({ ...data, onboarded: true })
      alert('تم الاستيراد ✓')
    } catch {
      alert('الملف غير صالح')
    }
  })
}
