// يُشغَّل كل ١٥ دقيقة من GitHub Actions: يرسل التذكير اليومي وتنبيهات الليالي المهمة عبر FCM.
// يحتاج متغير البيئة FIREBASE_SERVICE_ACCOUNT (محتوى ملف JSON لحساب الخدمة).
import { cert, initializeApp } from 'firebase-admin/app'
import { FieldValue, getFirestore } from 'firebase-admin/firestore'
import { getMessaging } from 'firebase-admin/messaging'

initializeApp({ credential: cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) })
const db = getFirestore()
const messaging = getMessaging()

const RAJAB_1 = Date.UTC(2026, 11, 10) // رجب 1 نهاراً (قبل الإزاحة)
const DAY = 86400000
// نافذة الإرسال: GitHub قد يؤخر الجدولة، فنرسل خلال ٣ ساعات بعد الوقت مرة واحدة فقط
const WINDOW_MIN = 180

const toMin = (t) => {
  const [h, m] = String(t).split(':').map(Number)
  return (h || 0) * 60 + (m || 0)
}

/** يوم رجب الذي نهاره هو أول جمعة (ليلته = ليلة الرغائب) */
function firstFridayDay(offset) {
  for (let n = 1; n <= 7; n++) if (new Date(RAJAB_1 + (n - 1 + offset) * DAY).getUTCDay() === 5) return n
  return 1
}

const nights = (offset) => [
  { id: 'raghaib', day: firstFridayDay(offset), body: 'اقتربت ليلة الرغائب، استعد لصلاتها بين المغرب والعشاء' },
  { id: 'nisf', day: 15, body: 'اقتربت ليلة النصف من رجب، ليلة غسل وزيارة وصلاة' },
  { id: 'mabath', day: 27, body: 'اقتربت ليلة المبعث الشريف، استعد لأعمالها' },
]

const now = Date.now()
const snap = await db.collection('push').get()
let sent = 0

for (const doc of snap.docs) {
  const p = doc.data()
  if (!p.token) continue
  // الوقت المحلي للمستخدم
  const local = new Date(now + (p.tzOffset ?? 0) * 60000)
  const localDate = local.toISOString().slice(0, 10)
  const minutes = local.getUTCHours() * 60 + local.getUTCMinutes()
  const offset = p.offset ?? 0
  const localDayStamp = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate())
  // رقم يوم رجب "نهاراً" لهذا التاريخ الميلادي
  const daytimeDay = Math.round((localDayStamp - RAJAB_1) / DAY) + 1 - offset
  const updates = {}
  const messages = []

  // التذكير اليومي
  const rt = toMin(p.reminderTime ?? '17:00')
  if (
    p.reminderEnabled &&
    p.lastDaily !== localDate &&
    minutes >= rt &&
    minutes < rt + WINDOW_MIN &&
    daytimeDay >= 0 &&
    daytimeDay <= 30
  ) {
    messages.push({ title: 'رفيق رجب', body: 'حان وقت تسجيل أعمال اليوم 🌙', tag: 'daily' })
    updates.lastDaily = localDate
  }

  // تنبيه قبل الليلة المهمة بساعة: ليلة اليوم N تبدأ عند غروب نهار اليوم N-1
  if (p.nightAlerts) {
    const ss = toMin(p.sunset ?? '17:00')
    for (const n of nights(offset)) {
      const key = `night_${n.id}`
      if (daytimeDay === n.day - 1 && minutes >= ss - 60 && minutes < ss && p[key] !== localDate) {
        messages.push({ title: 'رفيق رجب', body: n.body, tag: n.id })
        updates[key] = localDate
      }
    }
  }

  for (const m of messages) {
    try {
      await messaging.send({ token: p.token, data: m, webpush: { headers: { Urgency: 'high', TTL: '3600' } } })
      sent++
    } catch (e) {
      // رمز منتهي/غير صالح: نحذف الاشتراك
      if (String(e?.code).includes('registration-token-not-registered') || String(e?.code).includes('invalid-argument')) {
        await doc.ref.delete()
        break
      }
      console.error(doc.id, e?.code ?? e)
    }
  }
  if (Object.keys(updates).length) await doc.ref.set({ ...updates, sentAt: FieldValue.serverTimestamp() }, { merge: true })
}

console.log(`subscribers: ${snap.size}, sent: ${sent}`)
