import { useState } from 'react'
import { GoalsEditor } from '../components/GoalsEditor'
import { NotificationSetup } from '../components/NotificationSetup'
import { RecoveryCodeBox, RecoverForm } from '../components/Recovery'
import { Card, buttonClass, ghostButtonClass, inputClass } from '../components/ui'
import { createIdentity, firebaseConfigured } from '../lib/firebase'
import { setState, updateSettings, useAppState } from '../lib/store'

type Step = 'name' | 'code' | 'notify' | 'goals'

export function Onboarding() {
  const [step, setStep] = useState<Step>('name')
  const nickname = useAppState((s) => s.settings.nickname)
  const identity = useAppState((s) => s.identity)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [recovering, setRecovering] = useState(false)

  const next = async () => {
    if (step === 'name') {
      if (!firebaseConfigured) return setStep('notify')
      if (identity) return setStep('code')
      setBusy(true)
      setError('')
      try {
        const id = await createIdentity(nickname.trim())
        setState((s) => ({ ...s, identity: id }))
        setStep('code')
      } catch {
        setError('تعذّر الاتصال الآن — يمكنك المتابعة وإنشاء رمز الاسترجاع لاحقاً من الإعدادات')
      }
      setBusy(false)
    } else if (step === 'code') setStep('notify')
    else if (step === 'notify') setStep('goals')
    else setState((s) => ({ ...s, onboarded: true }))
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col px-5 py-8">
      <div className="mb-6 text-center">
        <div className="text-4xl text-gold">☾</div>
        <h1 className="mt-2 text-3xl font-semibold">رفيق رجب</h1>
        <p className="mt-1 text-muted">رفيقك في أعمال شهر رجب ١٤٤٨هـ</p>
      </div>

      <Card className="space-y-4">
        {step === 'name' && !recovering && (
          <>
            <label className="block">
              <span className="mb-2 block font-semibold">اختر اسماً مستعاراً</span>
              <input
                className={inputClass}
                maxLength={24}
                placeholder="مثلاً: عاشق الحسين"
                value={nickname}
                onChange={(e) => updateSettings({ nickname: e.target.value })}
                autoFocus
              />
            </label>
            <p className="text-sm leading-7 text-muted">
              يظهر هذا الاسم فقط في الترتيب مع نسبة إنجازك. كل أعمالك ويومياتك وأهدافك تبقى على جهازك.
            </p>
            {firebaseConfigured && (
              <button className="text-sm text-accent" onClick={() => setRecovering(true)}>
                لدي رمز استرجاع من جهاز سابق
              </button>
            )}
          </>
        )}
        {step === 'name' && recovering && (
          <>
            <RecoverForm onDone={() => (setRecovering(false), setStep('notify'))} />
            <button className="text-sm text-muted" onClick={() => setRecovering(false)}>
              رجوع
            </button>
          </>
        )}

        {step === 'code' && identity && <RecoveryCodeBox code={identity.recoveryCode} />}

        {step === 'notify' && (
          <>
            <div className="font-semibold">التذكير اليومي</div>
            <NotificationSetup />
          </>
        )}

        {step === 'goals' && (
          <>
            <p className="text-sm text-muted">اختياري — يمكنك تعبئتها لاحقاً من الإعدادات.</p>
            <GoalsEditor />
          </>
        )}

        {error && <p className="text-sm text-accent">{error}</p>}
      </Card>

      {!(step === 'name' && recovering) && (
        <div className="mt-4 flex gap-2">
          <button
            className={`${buttonClass} flex-1`}
            disabled={busy || (step === 'name' && !nickname.trim())}
            onClick={next}
          >
            {busy ? 'لحظة…' : step === 'goals' ? 'ابدأ' : step === 'code' ? 'حفظت الرمز، التالي' : 'التالي'}
          </button>
          {step === 'name' && error && (
            <button className={ghostButtonClass} onClick={() => setStep('notify')}>
              متابعة بدون اتصال
            </button>
          )}
          {(step === 'notify' || step === 'goals') && (
            <button className={ghostButtonClass} onClick={next}>
              تخطٍّ
            </button>
          )}
        </div>
      )}
    </div>
  )
}
