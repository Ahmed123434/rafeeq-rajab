// منطق "اليوم الهجري": اليوم يبدأ عند وقت الغروب التقريبي (من الإعدادات) لا عند منتصف الليل.
// رجب 1448 = 30 يوماً، والأول منه (نهاراً) = 2026-12-10 حسب الحساب الفلكي، ويمكن إزاحته ±1 من الإعدادات.

export const RAJAB_DAYS = 30
const RAJAB_1 = { y: 2026, m: 12, d: 10 }
// تقدير: نهاية رجب 2027-01-08 + شعبان ~29-30 يوماً.
const RAMADAN_1_ESTIMATE = { y: 2027, m: 2, d: 8 }

const AR_WEEKDAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']
const AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر']

/** "HH:MM" → دقائق منذ منتصف الليل */
export function parseTime(t: string): number {
  const [h, m] = t.split(':').map(Number)
  return (h || 0) * 60 + (m || 0)
}

function dayStamp(y: number, m: number, d: number) {
  return Date.UTC(y, m - 1, d) / 86400000
}

function localStamp(date: Date) {
  return dayStamp(date.getFullYear(), date.getMonth() + 1, date.getDate())
}

/** التاريخ الميلادي (نهار) ليوم رجب n */
export function gregorianOf(n: number, offset: number): Date {
  const stamp = dayStamp(RAJAB_1.y, RAJAB_1.m, RAJAB_1.d) + (n - 1) + offset
  const u = new Date(stamp * 86400000)
  return new Date(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate())
}

/**
 * رقم يوم رجب الحالي (قد يكون < 1 قبل الشهر أو > 30 بعده).
 * بعد وقت الغروب يُعتبر اليوم الهجري التالي قد بدأ.
 */
export function hijriDayAt(now: Date, sunset: string, offset: number): number {
  const minutes = now.getHours() * 60 + now.getMinutes()
  const shift = minutes >= parseTime(sunset) ? 1 : 0
  const start = dayStamp(RAJAB_1.y, RAJAB_1.m, RAJAB_1.d) + offset
  return localStamp(now) + shift - start + 1
}

/** لحظة بداية يوم رجب n (غروب اليوم الميلادي السابق) */
export function startOfDay(n: number, sunset: string, offset: number): Date {
  const eve = gregorianOf(n, offset)
  eve.setDate(eve.getDate() - 1)
  const mins = parseTime(sunset)
  eve.setHours(Math.floor(mins / 60), mins % 60, 0, 0)
  return eve
}

export function formatGregorian(date: Date) {
  return `${date.getDate()} ${AR_MONTHS[date.getMonth()]} ${date.getFullYear()}`
}

export function weekdayName(date: Date) {
  return AR_WEEKDAYS[date.getDay()]
}

/** عدد الأيام المتبقية تقريبياً لأول رمضان (مع احتساب أن اليوم يبدأ عند الغروب) */
export function daysToRamadan(now: Date, sunset: string, offset: number): number {
  const minutes = now.getHours() * 60 + now.getMinutes()
  const shift = minutes >= parseTime(sunset) ? 1 : 0
  const r = dayStamp(RAMADAN_1_ESTIMATE.y, RAMADAN_1_ESTIMATE.m, RAMADAN_1_ESTIMATE.d) + offset
  return r - (localStamp(now) + shift)
}

/** هل الوقت الحالي ليلاً (بين الغروب والشروق التقريبيين)؟ — للثيم التلقائي */
export function isNight(now: Date, sunset: string, sunrise: string) {
  const minutes = now.getHours() * 60 + now.getMinutes()
  return minutes >= parseTime(sunset) || minutes < parseTime(sunrise)
}

export const toArabicDigits = (v: number | string) =>
  String(v).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)])

export const clampDay = (n: number) => Math.min(RAJAB_DAYS, Math.max(1, n))
