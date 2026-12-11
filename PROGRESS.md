# رفيق رجب — سجل التقدّم

> يُحدَّث بعد كل خطوة. إن توقف العمل، ابدأ من قسم «التالي».

## القرارات
- React + Vite + TypeScript + Tailwind v4، وPWA عبر vite-plugin-pwa (injectManifest، ملف `src/sw.ts`).
- Node 26 LTS مثبّت في `C:\Program Files\nodejs`.
- Firebase: Anonymous Auth + Firestore (الليدربورد) + FCM (الإشعارات).
- الإشعارات المجدولة: GitHub Actions (cron مجاني) يرسل عبر FCM.
- القرآن: هدف صفحات يحدده المستخدم (افتراضي 5).
- الترتيب التراكمي: الأيام غير المسجّلة = صفر.
- الحسنات: تُعرض نصوص الروايات ومصادرها فقط، بلا أرقام مخترعة.
- نقل البيانات المحلية بين الأجهزة: بملف نسخة احتياطية JSON (لا تُرفع للخادم).

## مخطط Firestore
- `profiles/{profileId}`: { nickname, days: {"1": 80, ...}, updatedAt } — قراءة عامة.
- `keys/{recoveryCode}`: { profileId } — get فقط بمعرفة الرمز.
- `members/{uid}`: { profileId, code } — يربط الجهاز (uid مجهول) بالملف.
- `push/{uid}`: { token, reminderTime, tzOffset, nightAlerts, sunset, offset, ... } — لا يقرؤه إلا الخادم.

## تمّ
- [x] منطق اليوم الهجري عند الغروب + الإزاحة ±1 (`src/lib/hijri.ts`)
- [x] الصفحة الرئيسية: القائمة العامة + الخاصة + المخصصة، التقدم، اليوميات، «نسيت أمس؟»، ملخص اليوم المنتهي، العدّادات
- [x] صفحة الشهر + الإحصائيات الختامية، جدول الصيام
- [x] الليدربورد (يومي/تراكمي) + المزامنة
- [x] الإعداد الأول (اسم، رمز استرجاع، إشعارات، أهداف)
- [x] الإعدادات (كل البنود + تصدير/استيراد + أعمال مخصصة + ثيم)
- [x] Service Worker + أيقونات، والبناء `npm run build` ينجح

- [x] اختبار الواجهة في المتصفح (وضع الهاتف، فاتح/داكن) — الإعداد الأول، الرئيسية، الشهر، الثواب، الإعدادات
- [x] ثواب الأعمال + نصوص (؟) من الكتيّب والمصادر → `src/data/content.ts` (تحتاج مراجعة المستخدم)
- [x] `firestore.rules`
- [x] سكربت الإشعارات `scripts/send-reminders.mjs` + `.github/workflows/reminders.yml`
- [x] النشر على GitHub Pages `.github/workflows/deploy.yml`
- [x] دليل الإعداد خطوة بخطوة `FIREBASE_SETUP.md`

## الإعداد الفعلي (2026-12-11)
- [x] مشروع Firebase: `shahar-rajab-3d9d0` (Firestore في me-central2، Anonymous Auth، القواعد منشورة، مفتاح VAPID)
- [x] مفاتيح الويب في `.env.local` و`.env.production` (غير سرية)؛ الاتصال والقراءة مُختبران
- [x] المستودع: https://github.com/Ahmed123434/rafeeq-rajab (عام) — Pages مفعّلة بمصدر GitHub Actions
- [x] أضاف المستخدم سرّ `FIREBASE_SERVICE_ACCOUNT` والنطاق `ahmed123434.github.io` في Firebase (حسب قوله)
- رابط التطبيق: https://ahmed123434.github.io/rafeeq-rajab/

## الأدمن (2026-12-11)
- [x] حذف من الترتيب للأدمن: `config/admins.profileIds` (يدوي من لوحة Firebase)، والمحذوفون في `banned/{profileId}` — منشور
- [ ] المستخدم يلصق القواعد الجديدة وينشئ `config/admins` بمعرّف ملفه (لم يُختبر الحذف فعلياً بعد)

## التالي
- [x] التحقق من نجاح النشر وفتح الرابط
- [ ] اختبار التسجيل الأول (كتابة Firestore) والإشعارات من الهاتف
- [ ] التحقق من نجاح مهمة Rajab reminders
- [ ] مراجعة نصوص الروايات مع أهل الاختصاص
- [ ] حسم تعارضين بين القائمة والكتيّب: صلاة الليل (الكافرون مرة أم ٣؟) وصلاة سلمان (مخففة أم ٣٠ ركعة)
- [ ] نص عمل أم داود الكامل (غير موجود في الكتيّب المرفق)
