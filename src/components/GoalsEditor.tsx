import { setState, useAppState } from '../lib/store'
import { inputClass } from './ui'

/** "أهداف أسعى إليها في رجب" و"عادة أتركها، متى أبدأ" — محلية فقط */
export function GoalsEditor() {
  const goals = useAppState((s) => s.goals)
  const setGoals = (g: typeof goals) => setState((s) => ({ ...s, goals: g }))

  return (
    <div className="space-y-4">
      <div>
        <div className="mb-2 font-semibold">أهداف أسعى إليها في رجب</div>
        <div className="space-y-2">
          {goals.goals.map((g, i) => (
            <input
              key={i}
              className={inputClass}
              placeholder={`الهدف ${['الأول', 'الثاني', 'الثالث'][i] ?? ''}`}
              value={g}
              onChange={(e) => setGoals({ ...goals, goals: goals.goals.map((x, j) => (j === i ? e.target.value : x)) })}
            />
          ))}
        </div>
      </div>
      <div>
        <div className="mb-2 font-semibold">عادة أريد تركها</div>
        <div className="space-y-2">
          {goals.habits.map((h, i) => (
            <div key={i} className="flex gap-2">
              <input
                className={`${inputClass} flex-[2]`}
                placeholder="العادة"
                value={h.text}
                onChange={(e) =>
                  setGoals({ ...goals, habits: goals.habits.map((x, j) => (j === i ? { ...x, text: e.target.value } : x)) })
                }
              />
              <input
                className={`${inputClass} flex-1`}
                placeholder="متى أبدأ؟"
                value={h.start}
                onChange={(e) =>
                  setGoals({ ...goals, habits: goals.habits.map((x, j) => (j === i ? { ...x, start: e.target.value } : x)) })
                }
              />
            </div>
          ))}
        </div>
        <button
          className="mt-2 text-sm text-accent"
          onClick={() => setGoals({ ...goals, habits: [...goals.habits, { text: '', start: '' }] })}
        >
          + عادة أخرى
        </button>
      </div>
      <p className="text-xs text-muted">تُحفظ على جهازك فقط وتظهر كتذكير خفيف في الصفحة الرئيسية.</p>
    </div>
  )
}
