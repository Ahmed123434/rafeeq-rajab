// Firebase: هوية مجهولة + الليدربورد + رمز جهاز الإشعارات فقط.
// لا يُرفع إلى Firestore إلا: الاسم المستعار + نسبة إنجاز كل يوم (+ رمز الإشعارات ووقتها لمن فعّلها).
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
export const VAPID_KEY: string | undefined = import.meta.env.VITE_FIREBASE_VAPID_KEY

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

/** رفع الاسم المستعار + نسب الإنجاز اليومية فقط */
export async function pushScores(profileId: string, nickname: string, days: Record<string, number>) {
  await ensureUid()
  const { db } = fb()
  await setDoc(doc(db, 'profiles', profileId), { nickname, days, updatedAt: serverTimestamp() })
}

export type BoardRow = { id: string; nickname: string; days: Record<string, number> }

export async function fetchBoard(): Promise<BoardRow[]> {
  await ensureUid()
  const { db } = fb()
  const snap = await getDocs(collection(db, 'profiles'))
  return snap.docs.map((d) => ({ id: d.id, nickname: d.data().nickname ?? '', days: d.data().days ?? {} }))
}

export type PushPrefs = {
  token: string
  reminderEnabled: boolean
  reminderTime: string
  nightAlerts: boolean
  sunset: string
  offset: number
  /** فرق التوقيت عن UTC بالدقائق (مثلاً +180 للبحرين) */
  tzOffset: number
}

/** حفظ رمز الإشعارات ووقت التذكير ليُرسل الخادم المجدول التذكير */
export async function savePushPrefs(prefs: PushPrefs) {
  const uid = await ensureUid()
  const { db } = fb()
  await setDoc(doc(db, 'push', uid), { ...prefs, updatedAt: serverTimestamp() }, { merge: true })
}

export async function deletePushPrefs() {
  const uid = await ensureUid()
  await deleteDoc(doc(fb().db, 'push', uid))
}
