// أوقات الصلاة بالحساب المحلي (بدون إنترنت) — طريقة معهد الجيوفيزياء بطهران (الحساب الجعفري):
// الفجر ١٧٫٧°، المغرب ٤٫٥° بعد الغروب، العشاء ١٤°.
import { CalculationMethod, Coordinates, PrayerTimes, SunnahTimes } from 'adhan'

export type Place = { name: string; lat: number; lng: number }

export const CITIES: Place[] = [
  { name: 'المنامة', lat: 26.2235, lng: 50.5876 },
  { name: 'القطيف', lat: 26.5196, lng: 50.0115 },
  { name: 'الأحساء', lat: 25.3836, lng: 49.5862 },
  { name: 'الكويت', lat: 29.3759, lng: 47.9774 },
  { name: 'الدوحة', lat: 25.2854, lng: 51.531 },
  { name: 'دبي', lat: 25.2048, lng: 55.2708 },
  { name: 'مسقط', lat: 23.588, lng: 58.3829 },
  { name: 'الرياض', lat: 24.7136, lng: 46.6753 },
  { name: 'المدينة المنورة', lat: 24.4672, lng: 39.6111 },
  { name: 'النجف الأشرف', lat: 32.0259, lng: 44.3462 },
  { name: 'كربلاء المقدسة', lat: 32.616, lng: 44.0249 },
  { name: 'بغداد', lat: 33.3152, lng: 44.3661 },
  { name: 'البصرة', lat: 30.5085, lng: 47.7804 },
  { name: 'مشهد المقدسة', lat: 36.2605, lng: 59.6168 },
  { name: 'قم المقدسة', lat: 34.6416, lng: 50.8746 },
  { name: 'طهران', lat: 35.6892, lng: 51.389 },
  { name: 'بيروت', lat: 33.8938, lng: 35.5018 },
  { name: 'دمشق', lat: 33.5138, lng: 36.2765 },
]

export type DayTimes = { fajr: Date; sunrise: Date; dhuhr: Date; maghrib: Date; midnight: Date }

export function timesFor(place: Place, date: Date): DayTimes {
  const pt = new PrayerTimes(new Coordinates(place.lat, place.lng), date, CalculationMethod.Tehran())
  return {
    fajr: pt.fajr,
    sunrise: pt.sunrise,
    dhuhr: pt.dhuhr,
    maghrib: pt.maghrib,
    midnight: new SunnahTimes(pt).middleOfTheNight,
  }
}

/** "HH:MM" بالتوقيت المحلي */
export const hhmm = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`

export const PRAYER_NAMES: Record<'fajr' | 'dhuhr' | 'maghrib', string> = {
  fajr: 'الفجر',
  dhuhr: 'الظهر',
  maghrib: 'المغرب',
}

/** الصلاة القادمة (الفجر/الظهر/المغرب) ووقتها — بعد المغرب تكون فجر الغد */
export function nextPrayer(place: Place, now: Date): { key: keyof typeof PRAYER_NAMES; at: Date } {
  const t = timesFor(place, now)
  for (const key of ['fajr', 'dhuhr', 'maghrib'] as const) if (t[key] > now) return { key, at: t[key] }
  const tomorrow = new Date(now)
  tomorrow.setDate(tomorrow.getDate() + 1)
  return { key: 'fajr', at: timesFor(place, tomorrow).fajr }
}
