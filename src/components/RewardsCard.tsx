import { useState } from 'react'
import { CONTENT, LETTERS_PER_PAGE } from '../data/content'
import { deedScore, deedsFor } from '../lib/progress'
import { useAppState } from '../lib/store'
import { Card, Sheet } from './ui'
import { toArabicDigits } from '../lib/hijri'

/** "ما كسبته اليوم": ثواب الأعمال المنجزة كما ورد في الروايات، مع المصدر */
export function RewardsCard({ day }: { day: number }) {
  const s = useAppState((x) => x)
  const [open, setOpen] = useState(false)
  const { general, special } = deedsFor(day, s.customDeeds, s.settings)
  const earned = [...special, ...general]
    .filter((d) => deedScore(d, s.days[day], s, day) > 0 && CONTENT[d.id]?.rewards?.length)
    .map((d) => ({ deed: d, rewards: CONTENT[d.id].rewards! }))

  if (!earned.length) return null
  const counted = earned.flatMap((e) => e.rewards).reduce((n, r) => n + (r.hasanat ?? 0), 0)
  // القرآن: أقل تقدير ١٠ حسنات لكل حرف (القراءة خارج الصلاة)
  const pages = s.days[day]?.values.quran
  const quranEstimate = typeof pages === 'number' && pages > 0 ? pages * LETTERS_PER_PAGE * 10 : 0

  return (
    <>
      <button onClick={() => setOpen(true)} className="block w-full text-start">
        <Card className="border-green bg-green-soft">
          <div className="font-semibold text-green">ثواب أعمالك اليوم ✦</div>
          <div className="text-sm leading-7 text-muted">
            {toArabicDigits(earned.length)} من أعمالك ورد في ثوابها روايات عن أهل البيت (ع)
            {counted > 0 && ` · منها ما نُصّ على عدده: ${toArabicDigits(counted.toLocaleString('en'))} حسنة`}
            — اضغط للاطلاع
          </div>
          {quranEstimate > 0 && (
            <div className="mt-1 text-sm">
              قراءة القرآن: نحو <b>{toArabicDigits(quranEstimate.toLocaleString('en'))}</b> حسنة على أقل تقدير
            </div>
          )}
        </Card>
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="ثواب أعمالك اليوم">
        <p className="mb-4 text-sm leading-7 text-muted">
          نعرض ما ورد في الروايات بنصّه ومصدره، دون حساب أرقام لم تنصّ عليها الرواية. والقبول بيد الله تعالى.
        </p>
        {quranEstimate > 0 && (
          <p className="mb-4 rounded-2xl bg-surface-2 p-3 text-sm leading-7">
            تقدير حسنات القراءة: {toArabicDigits(pages as number)} صفحة × نحو {toArabicDigits(LETTERS_PER_PAGE)} حرفاً × ١٠ حسنات ={' '}
            <b>{toArabicDigits(quranEstimate.toLocaleString('en'))}</b> — وتتضاعف إلى ٥٠ أو ١٠٠ لكل حرف إن كانت القراءة في الصلاة.
          </p>
        )}
        <div className="space-y-4">
          {earned.map(({ deed, rewards }) => (
            <div key={deed.id}>
              <div className="mb-2 font-semibold text-accent">{deed.title}</div>
              {rewards.map((r, i) => (
                <figure key={i} className="mb-2 rounded-2xl border border-line p-4">
                  <blockquote className="dua text-lg">{r.text}</blockquote>
                  <figcaption className="mt-2 text-sm text-muted">{r.source}</figcaption>
                </figure>
              ))}
            </div>
          ))}
        </div>
      </Sheet>
    </>
  )
}
