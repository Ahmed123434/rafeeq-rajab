// Firebase: هوية مجهولة + الليدربورد فقط.
// لا يُرفع إلى Firestore إلا: الاسم المستعار + نسبة إنجاز كل يوم.
import { initializeApp, type FirebaseApp } from 'firebase/app'
import { getAuth, signInAnonymously } from 'firebase/auth'
import {
  doc,
  getDoc,
  getDocs,
  collection,
  getFirestore,
  serverTimestamp,
  setDoc,
  writeBatch,
  deleteDoc,
  type Firestore,
} from 'firebase/firestore'

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

export const firebaseConfigured = Boolean(config.apiKey && config.projectId)

let app: FirebaseApp | null = null
let db: Firestore | null = null

export function fb() {
  if (!firebaseConfigured) throw new Error('Firebase غير مُعدّ')
  if (!app) {
    app = initializeApp(config)
    db = getFirestore(app)
  }
  return { app: app!, db: db! }
}

export async function ensureUid(): Promise<string> {
  const auth = getAuth(fb().app)
  if (auth.currentUser) return auth.currentUser.uid
  const cred = await signInAnonymously(auth)
  return cred.user.uid
}

// أحرف واضحة بلا التباس (بدون O/0 و I/1/L)
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
function randomString(n: number, alphabet = ALPHABET) {
  const bytes = crypto.getRandomValues(new Uint8Array(n))
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('')
}

export type Identity = { profileId: string; recoveryCode: string }

/** إنشاء هوية جديدة: ملف في الليدربورد + رمز استرجاع */
export async function createIdentity(nickname: string): Promise<Identity> {
  const uid = await ensureUid()
  const { db } = fb()
  const profileId = randomString(20, 'abcdefghijklmnopqrstuvwxyz0123456789')
  const recoveryCode = randomString(8)
  const batch = writeBatch(db)
  batch.set(doc(db, 'keys', recoveryCode), { profileId })
  batch.set(doc(db, 'members', uid), { profileId, code: recoveryCode })
  batch.set(doc(db, 'profiles', profileId), { nickname, days: {}, updatedAt: serverTimestamp() })
  await batch.commit()
  return { profileId, recoveryCode }
}

/** ربط هذا الجهاز بهوية سابقة عبر رمز الاسترجاع */
export async function recoverIdentity(code: string): Promise<{ identity: Identity; nickname: string; days: Record<string, number> }> {
  const recoveryCode = code.trim().toUpperCase()
  const uid = await ensureUid()
  const { db } = fb()
  const key = await getDoc(doc(db, 'keys', recoveryCode))
  if (!key.exists()) throw new Error('رمز الاسترجاع غير صحيح')
  const profileId = key.data().profileId as string
  await setDoc(doc(db, 'members', uid), { profileId, code: recoveryCode })
  const profile = await getDoc(doc(db, 'profiles', profileId))
  const data = profile.data() ?? {}
  return { identity: { profileId, recoveryCode }, nickname: data.nickname ?? '', days: data.days ?? {} }
}

/**
 * هل ما زال حساب هذا الجهاز موجوداً على الخادم؟
 * 'ok' موجود | 'relinked' أُعيد ربط الجهاز برمزه | 'deleted' حُذف رمز الاسترجاع (حُذف الحساب)
 */
export async function checkAccount(identity: Identity): Promise<'ok' | 'relinked' | 'deleted'> {
  const uid = await ensureUid()
  const { db } = fb()
  const member = await getDoc(doc(db, 'members', uid))
  if (member.exists() && member.data().profileId === identity.profileId) {
    // الملف يُنشأ مع الحساب دائماً؛ فغيابه أو حظره يعني أن الأدمن (أو لوحة Firebase) حذفه
    const [profile, banned] = await Promise.all([
      getDoc(doc(db, 'profiles', identity.profileId)),
      getDoc(doc(db, 'banned', identity.profileId)),
    ])
    return profile.exists() && !banned.exists() ? 'ok' : 'deleted'
  }
  // ربما تغيّرت الهوية المجهولة للجهاز (مسح بيانات المتصفح جزئياً): نعيد الربط إن كان الرمز موجوداً
  const key = await getDoc(doc(db, 'keys', identity.recoveryCode))
  if (!key.exists()) return 'deleted'
  await setDoc(doc(db, 'members', uid), { profileId: identity.profileId, code: identity.recoveryCode })
  return 'relinked'
}

/** رفع الاسم المستعار + نسب الإنجاز اليومية فقط */
export async function pushScores(profileId: string, nickname: string, days: Record<string, number>) {
  await ensureUid()
  const { db } = fb()
  await setDoc(doc(db, 'profiles', profileId), { nickname, days, updatedAt: serverTimestamp() })
}

export type BoardRow = {
  id: string
  nickname: string
  days: Record<string, number>
  /** آخر رفع للنسب (ملّي ثانية) — للوحة الأدمن */
  updatedAt: number | null
}

export async function fetchBoard(): Promise<BoardRow[]> {
  await ensureUid()
  const { db } = fb()
  const snap = await getDocs(collection(db, 'profiles'))
  return snap.docs.map((d) => {
    const data = d.data()
    return {
      id: d.id,
      nickname: data.nickname ?? '',
      days: data.days ?? {},
      updatedAt: typeof data.updatedAt?.toMillis === 'function' ? data.updatedAt.toMillis() : null,
    }
  })
}

// ——— الختمة الجماعية ———
export type KhatmaPart = { by: string; name: string; done: boolean }
export type Khatma = { round: number; title: string; parts: Record<number, KhatmaPart> }

export async function fetchKhatma(): Promise<Khatma> {
  await ensureUid()
  const { db } = fb()
  const cfg = (await getDoc(doc(db, 'config', 'khatma'))).data()
  const round = typeof cfg?.round === 'number' ? cfg.round : 1
  const title = typeof cfg?.title === 'string' ? cfg.title : 'ختمة شهر رجب'
  const snap = await getDocs(collection(db, 'khatmas', String(round), 'parts'))
  const parts: Record<number, KhatmaPart> = {}
  snap.docs.forEach((d) => (parts[Number(d.id)] = d.data() as KhatmaPart))
  return { round, title, parts }
}

const partRef = (round: number, n: number) => doc(fb().db, 'khatmas', String(round), 'parts', String(n))

/** حجز جزء (تفشل القواعد إن سبقك أحد إليه) */
export async function reservePart(round: number, n: number, profileId: string, name: string) {
  await ensureUid()
  await setDoc(partRef(round, n), { by: profileId, name, done: false })
}

export async function setPartDone(round: number, n: number, part: KhatmaPart, done: boolean) {
  await ensureUid()
  await setDoc(partRef(round, n), { ...part, done })
}

export async function releasePart(round: number, n: number) {
  await ensureUid()
  await deleteDoc(partRef(round, n))
}

/** الأدمن: بدء ختمة جديدة بعنوان إهداء */
export async function startKhatma(round: number, title: string) {
  await ensureUid()
  await setDoc(doc(fb().db, 'config', 'khatma'), { round, title })
}

/** عدد الحسابات التي حذفها الأدمن (للوحة الأدمن) */
export async function fetchBannedCount(): Promise<number> {
  await ensureUid()
  return (await getDocs(collection(fb().db, 'banned'))).size
}

/** معرّفات ملفات الأدمن (config/admins.profileIds) */
export async function fetchAdminIds(): Promise<string[]> {
  await ensureUid()
  const ids = (await getDoc(doc(fb().db, 'config', 'admins'))).data()?.profileIds
  return Array.isArray(ids) ? ids.filter((x): x is string => typeof x === 'string') : []
}

/** هل هذا الملف ضمن قائمة الأدمن؟ */
export async function fetchIsAdmin(profileId: string): Promise<boolean> {
  return (await fetchAdminIds()).includes(profileId)
}

/** هل حذف الأدمن هذا الملف من الترتيب؟ */
export async function fetchIsBanned(profileId: string): Promise<boolean> {
  await ensureUid()
  return (await getDoc(doc(fb().db, 'banned', profileId))).exists()
}

/** حذف ملف من الترتيب ومنعه من الظهور مجدداً (للأدمن فقط — تفرضه القواعد) */
export async function adminDeleteProfile(profileId: string, nickname: string) {
  await ensureUid()
  const { db } = fb()
  const batch = writeBatch(db)
  batch.set(doc(db, 'banned', profileId), { nickname, at: serverTimestamp() })
  batch.delete(doc(db, 'profiles', profileId))
  await batch.commit()
}

/** حذف الحساب: الملف من الترتيب + رمز الاسترجاع + ربط الجهاز (+ اشتراك إشعارات قديم إن وُجد) */
export async function deleteAccount(identity: Identity) {
  const uid = await ensureUid()
  const { db } = fb()
  const batch = writeBatch(db)
  batch.delete(doc(db, 'profiles', identity.profileId))
  batch.delete(doc(db, 'keys', identity.recoveryCode))
  batch.delete(doc(db, 'push', uid))
  batch.delete(doc(db, 'members', uid))
  await batch.commit()
  // وأخيراً الهوية المجهولة نفسها (تختفي من قائمة Authentication)
  await getAuth(fb().app).currentUser?.delete().catch(() => {})
}
