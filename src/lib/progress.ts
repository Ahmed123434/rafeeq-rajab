import { GENERAL_DEEDS, specialDeedsFor, type Deed, type DeedKind } from '../data/deeds'
import type { AppState, CustomDeed, DayLog, Settings } from './store'
import { RAJAB_DAYS } from './hijri'

function customToDeed(c: CustomDeed): Deed {
  return {
    id: `custom:${c.id}`,
    title: c.title,
    kind: c.type === 'check' ? { type: 'check' } : { type: 'counter', unit: '', target: c.target },
  }
}

export function customDeedsFor(day: number, customs: CustomDeed[]): Deed[] {
  return customs.filter((c) => c.days === 'all' || c.days.includes(day)).map(customToDeed)
}

/** هدف البند الكمّي: رقم ثابت أو قيمة من الإعدادات */
export function counterTarget(kind: Extract<DeedKind, { type: 'counter' }>, settings: Settings) {
  return typeof kind.target === 'number' ? kind.target : settings[kind.target]
}

/** كل بنود اليوم: العامة + الخاصة + المخصصة (يُخفى القضاء إن أوقفه المستخدم من الإعدادات) */
export function deedsFor(day: number, customs: CustomDeed[], settings: Settings) {
  const general = GENERAL_DEEDS.filter((d) => !(d.id === 'qada' && (!settings.qadaEnabled || settings.qadaTarget <= 0)))
  return { general, special: specialDeedsFor(day), custom: customDeedsFor(day, customs) }
}

/** مجموع الصلوات المقضية في كل الأيام */
export function qadaDone(s: AppState) {
  return Object.values(s.days).reduce((n, d) => n + (typeof d.values.qada === 'number' ? d.values.qada : 0), 0)
}

/** نسبة إنجاز بند واحد بين 0 و 1 */
export function deedScore(deed: Deed, log: DayLog | undefined, s: AppState, day: number): number {
  const v = log?.values[deed.id]
  switch (deed.kind.type) {
    case 'check':
      return v === true ? 1 : 0
    case 'multi': {
      const arr = Array.isArray(v) ? v : []
      return arr.filter(Boolean).length / deed.kind.parts.length
    }
    case 'counter': {
      const target = counterTarget(deed.kind, s.settings)
      const n = typeof v === 'number' ? v : 0
      return target > 0 ? Math.min(1, n / target) : n > 0 ? 1 : 0
    }
    case 'fast': {
      const st = s.fasting[day]?.status
      return st === 'mustahab' || st === 'qada' ? 1 : 0
    }
  }
}

export type DayProgress = { percent: number; done: number; total: number }

export function dayProgress(day: number, s: AppState): DayProgress {
  const { general, special, custom } = deedsFor(day, s.customDeeds, s.settings)
  const all = [...general, ...special, ...custom]
  const log = s.days[day]
  let sum = 0
  let done = 0
  for (const d of all) {
    const sc = deedScore(d, log, s, day)
    sum += sc
    if (sc >= 1) done++
  }
  return { percent: Math.round((sum / all.length) * 100), done, total: all.length }
}

export function fastedOn(day: number, s: AppState) {
  const st = s.fasting[day]?.status
  return st === 'mustahab' || st === 'qada'
}

/** إحصائيات من يوم 1 حتى upTo */
export function monthStats(s: AppState, upTo: number) {
  const last = Math.min(RAJAB_DAYS, Math.max(0, upTo))
  let sum = 0
  let full = 0
  let fasts = 0
  let streak = 0
  let best = 0
  for (let d = 1; d <= last; d++) {
    const p = dayProgress(d, s).percent
    sum += p
    if (p === 100) {
      full++
      streak++
      best = Math.max(best, streak)
    } else streak = 0
    if (fastedOn(d, s)) fasts++
  }
  return { average: last ? Math.round(sum / last) : 0, fullDays: full, fastDays: fasts, bestStreak: best, days: last }
}
