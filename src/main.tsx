import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import './index.css'
import './lib/install' // يلتقط حدث التثبيت قبل رسم الواجهة
import { migrateIn, migrateOut } from './lib/migrate'

async function start() {
  // الرابط القديم: ننقل المستخدم وبياناته للرابط الجديد ولا نرسم شيئاً
  if (await migrateOut()) return
  // الرابط الجديد: نستلم البيانات المنقولة قبل تحميل المخزن (App يحمّله عند استيراده)
  await migrateIn()
  const { default: App } = await import('./App')
  registerSW({ immediate: true })
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}

void start()
