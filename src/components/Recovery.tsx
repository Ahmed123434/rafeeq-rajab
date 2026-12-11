import { useState } from 'react'
import { recoverIdentity } from '../lib/firebase'
import { setState } from '../lib/store'
import { buttonClass, inputClass } from './ui'

export function RecoveryCodeBox({ code }: { code: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <div className="space-y-3 text-center">
      <div className="font-semibold">رمز الاسترجاع الخاص بك</div>
      <div dir="ltr" className="rounded-2xl border-2 border-dashed border-gold bg-accent-soft py-4 font-mono text-3xl tracking-[.3em]">
        {code}
      </div>
      <button
        className="text-sm text-accent"
        onClick={() => navigator.clipboard?.writeText(code).then(() => setCopied(true))}
      >
        {copied ? 'نُسخ ✓' : 'نسخ الرمز'}
      </button>
      <p className="rounded-xl bg-surface-2 p-3 text-sm leading-7">
        ⚠️ احفظ هذا الرمز (صورة شاشة أو ملاحظة). ستحتاجه لاسترجاع ترتيبك إن غيّرت جهازك أو مسحت بيانات المتصفح، ولا يمكن
        استعادته بدونه.
      </p>
    </div>
  )
}

/** إدخال رمز الاسترجاع لربط هذا الجهاز بالهوية السابقة */
export function RecoverForm({ onDone }: { onDone: () => void }) {
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async () => {
    setBusy(true)
    setError('')
    try {
      const { identity, nickname } = await recoverIdentity(code)
      setState((s) => ({ ...s, identity, settings: { ...s.settings, nickname: nickname || s.settings.nickname } }))
      onDone()
    } catch (e) {
      setError(e instanceof Error && e.message.includes('رمز') ? e.message : 'تعذّر الاسترجاع — تحقق من الاتصال والرمز')
    }
    setBusy(false)
  }

  return (
    <div className="space-y-3">
      <div className="font-semibold">استرجاع تقدّمي السابق</div>
      <input
        dir="ltr"
        className={`${inputClass} text-center font-mono text-xl tracking-[.25em] uppercase`}
        placeholder="XXXXXXXX"
        maxLength={8}
        value={code}
        onChange={(e) => setCode(e.target.value)}
      />
      <p className="text-xs leading-6 text-muted">
        يُعيد هذا ربط اسمك ونسبك في الترتيب. أما الأعمال واليوميات فهي على الجهاز القديم — انقلها بملف النسخة الاحتياطية من
        الإعدادات.
      </p>
      {error && <p className="text-sm text-accent">{error}</p>}
      <button className={`${buttonClass} w-full`} disabled={busy || code.trim().length < 6} onClick={submit}>
        {busy ? 'جارٍ الاسترجاع…' : 'استرجاع'}
      </button>
    </div>
  )
}
