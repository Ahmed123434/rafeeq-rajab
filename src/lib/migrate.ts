// الانتقال من الرابط القديم (GitHub Pages) إلى الرابط الجديد مع نقل بيانات المستخدم كاملة.
// البيانات تُنقل داخل جزء "#" من الرابط، وهو لا يُرسل لأي خادم إطلاقاً.
import { STORAGE_KEY } from './storageKey'

export const NEW_ORIGIN = 'https://rajab1448.web.app'
const OLD_HOST = 'ahmed123434.github.io'
const PARAM = '#import='

function toBase64Url(bytes: Uint8Array) {
  let bin = ''
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(s: string) {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(bin, (c) => c.charCodeAt(0))
}

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream) {
  const out = new Blob([bytes]).stream().pipeThrough(stream)
  return new Uint8Array(await new Response(out).arrayBuffer())
}

/** ضغط (إن أمكن) ثم ترميز: البادئة z = مضغوط، p = نص عادي للمتصفحات القديمة */
export async function encodeState(text: string) {
  const bytes = new TextEncoder().encode(text)
  if ('CompressionStream' in window) return 'z' + toBase64Url(await pipe(bytes, new CompressionStream('gzip')))
  return 'p' + toBase64Url(bytes)
}

export async function decodeState(payload: string) {
  const bytes = fromBase64Url(payload.slice(1))
  const raw = payload[0] === 'z' ? await pipe(bytes, new DecompressionStream('gzip')) : bytes
  return new TextDecoder().decode(raw)
}

/** على الرابط القديم: انقل المستخدم وبياناته للرابط الجديد. يُرجع true إن بدأ النقل */
export async function migrateOut(): Promise<boolean> {
  if (location.hostname !== OLD_HOST) return false
  document.getElementById('root')!.innerHTML =
    '<p style="padding:3rem 1rem;text-align:center;font-family:sans-serif;line-height:2">انتقل رفيق رجب إلى رابط جديد…<br>جارٍ نقلك مع بياناتك</p>'
  let target = NEW_ORIGIN + '/'
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) target += PARAM + (await encodeState(raw))
  } catch {
    // إن تعذّر النقل ننتقل بدون بيانات (تبقى محفوظة على الرابط القديم وفي النسخة الاحتياطية)
  }
  location.replace(target)
  return true
}

/** على الرابط الجديد: استلام البيانات القادمة من الرابط القديم (مرة واحدة، دون الكتابة فوق بيانات موجودة) */
export async function migrateIn() {
  if (!location.hash.startsWith(PARAM)) return
  const payload = location.hash.slice(PARAM.length)
  history.replaceState(null, '', location.pathname + location.search)
  try {
    const text = await decodeState(payload)
    const incoming = JSON.parse(text) as { onboarded?: boolean }
    const existing = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as { onboarded?: boolean } | null
    if (incoming?.onboarded && !existing?.onboarded) localStorage.setItem(STORAGE_KEY, text)
  } catch {
    // بيانات تالفة: نتجاهلها ويبدأ المستخدم من شاشة الاسم
  }
}
