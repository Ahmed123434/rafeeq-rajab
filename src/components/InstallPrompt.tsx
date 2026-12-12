import { useState, type ReactNode } from 'react'
import { promptInstall, useInstallMode } from '../lib/install'
import { setState, useAppState } from '../lib/store'
import { Card, Sheet, buttonClass, ghostButtonClass } from './ui'

/** بطاقة أعلى الصفحة الرئيسية (تختفي بعد التثبيت أو عند إغلاقها) */
export function InstallCard() {
  const mode = useInstallMode()
  const dismissed = useAppState((s) => s.installDismissed)
  if (mode === 'installed' || dismissed) return null
  return (
    <Card className="flex items-center gap-3 border-gold bg-accent-soft">
      <div className="text-3xl">📲</div>
      <div className="min-w-0 flex-1">
        <div className="font-semibold">ثبّت رفيق رجب على هاتفك</div>
        <div className="text-xs leading-5 text-muted">يفتح كتطبيق من الشاشة الرئيسية ويعمل بدون إنترنت</div>
      </div>
      <div className="flex flex-col items-end gap-1">
        <InstallButton className={`${buttonClass} px-3 py-2 text-sm`} label="تثبيت" />
        <button className="text-xs text-muted" onClick={() => setState((s) => ({ ...s, installDismissed: true }))}>
          لاحقاً
        </button>
      </div>
    </Card>
  )
}

/** زر التثبيت: نافذة المتصفح مباشرة على أندرويد، وشرح مصوّر على آيفون */
export function InstallButton({ className = `${ghostButtonClass} w-full`, label = '📲 ثبّت التطبيق على هاتفك' }: { className?: string; label?: string }) {
  const mode = useInstallMode()
  const [guide, setGuide] = useState(false)
  if (mode === 'installed') return null

  const onClick = async () => {
    if (mode === 'prompt') {
      if (!(await promptInstall())) setGuide(false)
    } else setGuide(true)
  }

  return (
    <>
      <button className={className} onClick={onClick}>
        {label}
      </button>
      <Sheet open={guide} onClose={() => setGuide(false)} title="تثبيت التطبيق على الشاشة الرئيسية">
        {mode === 'ios' ? <IosGuide /> : <AndroidGuide />}
      </Sheet>
    </>
  )
}

function Step({ n, icon, children }: { n: number; icon: ReactNode; children: ReactNode }) {
  return (
    <li className="flex items-center gap-3 rounded-2xl border border-line bg-surface-2 p-3">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent font-semibold text-accent-ink">{n}</span>
      <span className="min-w-0 flex-1 leading-7">{children}</span>
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-line bg-surface text-[#0a84ff]">{icon}</span>
    </li>
  )
}

const svg = (children: ReactNode) => (
  <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
    {children}
  </svg>
)
// أيقونات مشابهة لأيقونات سفاري حتى يتعرّف عليها المستخدم
const ShareIcon = () => svg(<><path d="M12 3v12M8 7l4-4 4 4" /><path d="M7 10H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2h-1" /></>)
const AddIcon = () => svg(<><rect x="4" y="4" width="16" height="16" rx="4" /><path d="M12 8v8M8 12h8" /></>)
const MenuIcon = () => svg(<><circle cx="12" cy="5" r="1.3" fill="currentColor" /><circle cx="12" cy="12" r="1.3" fill="currentColor" /><circle cx="12" cy="19" r="1.3" fill="currentColor" /></>)
const PhoneIcon = () => svg(<><rect x="7" y="2.5" width="10" height="19" rx="2.5" /><path d="M12 7v7M9 11l3 3 3-3" /></>)

function IosGuide() {
  return (
    <div className="space-y-3">
      <p className="text-sm leading-7 text-muted">افتح هذا الرابط في <b>سفاري</b>، ثم:</p>
      <ol className="space-y-2">
        <Step n={1} icon={<ShareIcon />}>
          اضغط زر <b>المشاركة</b> أسفل الشاشة (المربّع والسهم للأعلى)
        </Step>
        <Step n={2} icon={<AddIcon />}>
          انزل في القائمة واختر <b>«إضافة إلى الشاشة الرئيسية»</b>
        </Step>
        <Step n={3} icon={<span className="text-base font-semibold">إضافة</span>}>
          اضغط <b>«إضافة»</b> في الأعلى — وستجد أيقونة الهلال ☾ على شاشتك
        </Step>
      </ol>
      <p className="text-xs leading-6 text-muted">بعدها افتح التطبيق دائماً من الأيقونة. (في متصفح كروم على الآيفون: زر المشاركة أعلى الشاشة بجانب شريط العنوان.)</p>
    </div>
  )
}

function AndroidGuide() {
  return (
    <div className="space-y-3">
      <ol className="space-y-2">
        <Step n={1} icon={<MenuIcon />}>
          اضغط زر <b>القائمة ⋮</b> أعلى المتصفح
        </Step>
        <Step n={2} icon={<PhoneIcon />}>
          اختر <b>«تثبيت التطبيق»</b> أو <b>«إضافة إلى الشاشة الرئيسية»</b>
        </Step>
        <Step n={3} icon={<span className="text-base font-semibold">تثبيت</span>}>
          أكّد بالضغط على <b>«تثبيت»</b> — وستجد أيقونة الهلال ☾ على شاشتك
        </Step>
      </ol>
      <p className="text-xs leading-6 text-muted">إن لم يظهر الخيار، افتح الرابط في متصفح Chrome.</p>
    </div>
  )
}
