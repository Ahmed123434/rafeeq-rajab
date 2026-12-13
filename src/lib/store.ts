// كل بيانات المستخدم الشخصية تُحفظ محلياً فقط (localStorage) ولا تُرفع لأي خادم.
import { useSyncExternalStore } from 'react'
import { STORAGE_KEY as KEY } from './storageKey'
import type { Place } from './prayer'

export type ThemeMode = 'auto' | 'light' | 'dark'
export type FastStatus = '' | 'none' | 'mustahab' | 'qada' | 'na'

export type Settings = {
  nickname: string
  sunset: string // وقت بداية اليوم التقريبي "HH:MM"
  sunrise: string // نهاية الليل التقريبية (للثيم)
  offset: number // إزاحة بداية رجب: -1 | 0 | 1
  theme: ThemeMode
  quranTarget: number
  tahlilTarget: number
  salawatTarget: number
  /** إظهار بند الصلوات الفائتة في أعمال اليوم */
  qadaEnabled: boolean
  /** الهدف اليومي لقضاء الصلوات */
  qadaTarget: number
  /** مجموع الصلوات الفائتة التي على المستخدم (اختياري، لعرض المتبقي) */
  qadaOwed: number
  /** تكبير خط القارئ (القرآن والأدعية) */
  readerScale: number
  /** مدينة المستخدم لأوقات الصلاة (محلياً فقط)؛ عند تحديدها يُعتمد المغرب الحقيقي لبدء اليوم */
  location: Place | null
}

export type DayLog = {
  values: Record<string, boolean | boolean[] | number>
  notes: Record<string, string>
  journal: string
}

export type CustomDeed = {
  id: string
  title: string
  type: 'check' | 'counter'
  target: number
  days: 'all' | number[]
}

export type Goals = {
  goals: string[]
  habits: { text: string; start: string }[]
}

export type Identity = {
  /** معرّف الملف في الليدربورد (يبقى ثابتاً عبر الأجهزة) */
  profileId: string
  recoveryCode: string
}

export type AppState = {
  onboarded: boolean
  settings: Settings
  days: Record<number, DayLog>
  fasting: Record<number, { status: FastStatus; note: string }>
  customDeeds: CustomDeed[]
  goals: Goals
  identity: Identity | null
  /** آخر يوم فتح فيه المستخدم التطبيق — لبطاقة ملخص اليوم المنتهي */
  lastSeenDay: number
  /** آخر صفحة مصحف فُتحت */
  quranPage: number
  /** صفحات المصحف المحسوبة في ورد كل يوم (لمنع العدّ مرتين) */
  quranRead: Record<number, number[]>
  /** آخر SESSION_EPOCH طبّقه هذا الجهاز */
  sessionEpoch: number
  /** أُغلقت بطاقة «ثبّت التطبيق» في الصفحة الرئيسية */
  installDismissed: boolean
  /** معرّفات الأدعية المفضّلة في المكتبة */
  favorites: string[]
}


/**
 * رقم «جلسة» التطبيق: رفعه يُخرج كل المستخدمين (ما عدا الأدمن) إلى شاشة تسجيل الاسم مرة واحدة.
 * 1 = إعادة ضبط 2026-12-12 بطلب المستخدم.
 */
export const SESSION_EPOCH = 1

export const DEFAULT_SETTINGS: Settings = {
  nickname: '',
  sunset: '17:00',
  sunrise: '06:00',
  offset: 0,
  theme: 'auto',
  quranTarget: 5,
  tahlilTarget: 100,
  salawatTarget: 100,
  qadaEnabled: true,
  qadaTarget: 5,
  qadaOwed: 0,
  readerScale: 1,
  location: null,
}

const initial: AppState = {
  onboarded: false,
  settings: DEFAULT_SETTINGS,
  days: {},
  fasting: {},
  customDeeds: [],
  goals: { goals: ['', '', ''], habits: [{ text: '', start: '' }] },
  identity: null,
  lastSeenDay: 0,
  quranPage: 1,
  quranRead: {},
  sessionEpoch: SESSION_EPOCH,
  installDismissed: false,
  favorites: [],
}

function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return initial
    const parsed = JSON.parse(raw) as Partial<AppState>
    // الأجهزة القديمة (قبل هذا الحقل) تُعتبر في الجلسة 0 فتطبّق إعادة الضبط
    return { ...initial, ...parsed, sessionEpoch: parsed.sessionEpoch ?? 0, settings: { ...DEFAULT_SETTINGS, ...parsed.settings } }
  } catch {
    return initial
  }
}

let state: AppState = load()
const listeners = new Set<() => void>()

export function getState() {
  return state
}

export function setState(update: (s: AppState) => AppState) {
  state = update(state)
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    // التخزين غير متاح (وضع خاص مثلاً) — نكمل في الذاكرة فقط
  }
  listeners.forEach((l) => l())
}

function subscribe(l: () => void) {
  listeners.add(l)
  return () => listeners.delete(l)
}

export function useAppState<T>(select: (s: AppState) => T): T {
  return useSyncExternalStore(subscribe, () => select(state))
}

export const emptyDay = (): DayLog => ({ values: {}, notes: {}, journal: '' })

export function updateDay(day: number, fn: (d: DayLog) => DayLog) {
  setState((s) => ({ ...s, days: { ...s.days, [day]: fn(s.days[day] ?? emptyDay()) } }))
}

export function setFast(day: number, status: FastStatus, note?: string) {
  setState((s) => {
    const prev = s.fasting[day] ?? { status: '', note: '' }
    return { ...s, fasting: { ...s.fasting, [day]: { status, note: note ?? prev.note } } }
  })
}

export function updateSettings(patch: Partial<Settings>) {
  setState((s) => ({ ...s, settings: { ...s.settings, ...patch } }))
}

/** استبدال كامل للحالة (استيراد نسخة احتياطية) */
export function replaceState(next: AppState) {
  setState(() => ({ ...initial, ...next, settings: { ...DEFAULT_SETTINGS, ...next.settings } }))
}
