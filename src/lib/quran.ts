// نص القرآن من api.alquran.cloud (الرسم العثماني، صفحات المصحف المدني ٦٠٤).
// كل صفحة تُفتح مرة تُحفظ في Service Worker فتعمل بعدها بدون إنترنت.

export const QURAN_PAGES = 604
const API = 'https://api.alquran.cloud/v1'
const META_KEY = 'rafeeq-quran-meta:v1'

export type Surah = { number: number; name: string; ayahs: number; startPage: number }

export type Ayah = {
  number: number
  text: string
  numberInSurah: number
  surah: { number: number; name: string }
  juz: number
}

type MetaResponse = {
  data: {
    surahs: { references: { number: number; name: string; numberOfAyahs: number }[] }
    pages: { references: { surah: number; ayah: number }[] }
  }
}

/** فهرس السور مع صفحة بداية كل سورة (يُحفظ محلياً بعد أول تحميل) */
export async function loadSurahs(): Promise<Surah[]> {
  try {
    const cached = localStorage.getItem(META_KEY)
    if (cached) return JSON.parse(cached)
  } catch {
    // نكمل بالتحميل
  }
  const res = await fetch(`${API}/meta`)
  if (!res.ok) throw new Error('meta')
  const { data } = (await res.json()) as MetaResponse
  const pages = data.pages.references
  const surahs = data.surahs.references.map((s) => {
    // آخر صفحة تبدأ قبل (أو عند) أول آية من السورة
    let start = 1
    for (let p = 0; p < pages.length; p++) {
      const r = pages[p]
      if (r.surah < s.number || (r.surah === s.number && r.ayah <= 1)) start = p + 1
      else break
    }
    return { number: s.number, name: s.name, ayahs: s.numberOfAyahs, startPage: start }
  })
  try {
    localStorage.setItem(META_KEY, JSON.stringify(surahs))
  } catch {
    // لا بأس
  }
  return surahs
}

export async function loadPage(page: number): Promise<Ayah[]> {
  const res = await fetch(`${API}/page/${page}/quran-uthmani`)
  if (!res.ok) throw new Error('page')
  const { data } = (await res.json()) as { data: { ayahs: Ayah[] } }
  return data.ayahs.map((a) => ({ ...a, text: toKfgqpc(a.text) }))
}

/**
 * تحويل ترميز نص Tanzil إلى ترميز خط مجمع الملك فهد (KFGQPC HAFS).
 * اصطلاح Tanzil (متحقَّق منه على المصحف كاملاً بالنظر للحرف التالي):
 * - التنوين المتتابع (إخفاء/إدغام): فتحتان أو ضمّتان + ميم سفلية (06ED)، وكسرتان + ميم علوية (06E2)
 *   ← الخط يرسمه برموز خاصة: فتحتان 0657، ضمّتان 065E، كسرتان 0656
 * - الإقلاب (قبل الباء): فتحتان أو ضمّتان + ميم علوية، وكسرتان + ميم سفلية
 *   ← في المصحف: حركة واحدة + ميم صغيرة (فوق مع الفتحة والضمة، تحت مع الكسرة)
 * - الصفر المستدير (الحرف غير المنطوق كواو «أُولئك»): 06DF ← 06E0
 */
const KFGQPC_MAP: [RegExp, string][] = [
  [/ًۭ/g, 'ٗ'],
  [/ٌۭ/g, 'ٞ'],
  [/ٍۢ/g, 'ٖ'],
  [/ًۢ/g, 'َۢ'],
  [/ٌۢ/g, 'ُۢ'],
  [/ٍۭ/g, 'ِۭ'],
  [/۟/g, '۠'],
]

function toKfgqpc(text: string) {
  return KFGQPC_MAP.reduce((t, [re, to]) => t.replace(re, to), text)
}

/** البسملة في أول كل سورة (عدا الفاتحة والتوبة) تأتي ملتصقة بالآية الأولى؛ نفصلها لتُعرض في سطر مستقل */
export function splitBasmala(a: Ayah): { basmala: boolean; text: string } {
  const text = a.text.replace(/^﻿/, '')
  if (a.numberInSurah !== 1 || a.surah.number === 1 || a.surah.number === 9) return { basmala: false, text }
  const words = text.split(' ')
  if (words[0]?.startsWith('بِسْمِ') && words.length > 4) return { basmala: true, text: words.slice(4).join(' ') }
  return { basmala: false, text }
}
