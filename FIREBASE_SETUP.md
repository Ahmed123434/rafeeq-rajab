# دليل الإعداد خطوة بخطوة

التطبيق يعمل الآن محلياً بدون أي إعداد (الأعمال، اليوميات، الصيام، الشهر).
تحتاج هذه الخطوات فقط لتفعيل **الترتيب (الليدربورد)** و**الإشعارات** و**نشر التطبيق برابط** تشاركه.

المجموع: نحو ٣٠–٤٥ دقيقة، ومجاني بالكامل (بدون بطاقة دفع).

---

## الجزء ١: إنشاء مشروع Firebase

1. افتح https://console.firebase.google.com وسجّل الدخول بحساب Google.
2. اضغط **Create a project** (إنشاء مشروع).
3. الاسم: مثلاً `rafeeq-rajab` ← Continue.
4. Google Analytics: **أوقفه** (غير مطلوب) ← Create project ← انتظر ثم Continue.

## الجزء ٢: تفعيل الهوية المجهولة (Anonymous Auth)

1. من القائمة الجانبية: **Build ← Authentication** ← **Get started**.
2. تبويب **Sign-in method** ← اختر **Anonymous** ← فعّل **Enable** ← Save.

## الجزء ٣: تفعيل قاعدة البيانات (Firestore)

1. من القائمة: **Build ← Firestore Database** ← **Create database**.
2. الموقع (Location): اختر الأقرب لك، مثلاً `eur3` أو `me-central1` ← Next.
3. اختر **Start in production mode** ← Create.
4. بعد الإنشاء: تبويب **Rules** ← امسح كل المحتوى والصق محتوى ملف `firestore.rules` الموجود في مجلد المشروع ← **Publish**.

## الجزء ٤: الحصول على مفاتيح الإعداد

1. اضغط ⚙️ بجانب **Project Overview** ← **Project settings**.
2. في الأسفل عند **Your apps** اضغط أيقونة الويب `</>`.
3. اسم التطبيق: `rafeeq-rajab` (لا تفعّل Firebase Hosting) ← Register app.
4. سيظهر كود فيه `firebaseConfig = { apiKey: "...", ... }`. **انسخ هذه القيم.**
5. في مجلد المشروع: انسخ الملف `.env.example` وسمّه `.env.local`، وضع كل قيمة مقابل اسمها:

   | في Firebase | في `.env.local` |
   |---|---|
   | apiKey | VITE_FIREBASE_API_KEY |
   | authDomain | VITE_FIREBASE_AUTH_DOMAIN |
   | projectId | VITE_FIREBASE_PROJECT_ID |
   | storageBucket | VITE_FIREBASE_STORAGE_BUCKET |
   | messagingSenderId | VITE_FIREBASE_MESSAGING_SENDER_ID |
   | appId | VITE_FIREBASE_APP_ID |

> هذه المفاتيح ليست سرية (تظهر في أي موقع يستخدم Firebase)، والحماية الحقيقية في ملف القواعد.

## الجزء ٥: مفتاح الإشعارات (VAPID)

1. في **Project settings** ← تبويب **Cloud Messaging**.
2. أسفل الصفحة عند **Web Push certificates** ← **Generate key pair**.
3. انسخ المفتاح الطويل وضعه في `.env.local` مقابل `VITE_FIREBASE_VAPID_KEY`.

## الجزء ٦: مفتاح الخادم لإرسال الإشعارات (سرّي!)

1. **Project settings** ← تبويب **Service accounts** ← **Generate new private key** ← Generate key.
2. سيُحمَّل ملف JSON. **هذا الملف سرّي جداً — لا ترسله لأحد ولا تضعه داخل مجلد المشروع.** سنضعه في GitHub كـ Secret في الجزء ٨.

---

## الجزء ٧: رفع المشروع إلى GitHub

1. أنشئ حساباً على https://github.com إن لم يكن لديك.
2. اضغط **+** ← **New repository**. الاسم: `rafeeq-rajab`. اختر **Public** (ضروري لكي يكون النشر والجدولة مجانيين بلا حدود؛ لا توجد فيه أي بيانات شخصية أو أسرار) ← Create repository.
3. ارفع ملفات المشروع (سأساعدك في هذه الخطوة بأوامر git جاهزة عندما تصل إليها، أو استخدم **uploading an existing file** في صفحة المستودع وارفع كل شيء **عدا** `node_modules` و`dist` و`.env.local`).

## الجزء ٨: إعداد GitHub (المتغيرات والأسرار)

في صفحة المستودع: **Settings ← Secrets and variables ← Actions**.

(مفاتيح الويب غير السرية موجودة في ملف `.env.production` داخل المشروع، فلا حاجة لإضافتها هنا.)

1. تبويب **Secrets** ← **New repository secret**:
   - الاسم: `FIREBASE_SERVICE_ACCOUNT`
   - القيمة: افتح ملف JSON من الجزء ٦ بالمفكرة (Notepad)، انسخ **كل** محتواه والصقه.

## الجزء ٩: النشر على GitHub Pages

1. **Settings ← Pages** ← عند **Source** اختر **GitHub Actions**.
2. تبويب **Actions** في المستودع ← **Deploy to GitHub Pages** ← **Run workflow**.
3. بعد دقيقتين يظهر الرابط: `https://<اسم-حسابك>.github.io/rafeeq-rajab/` — هذا رابط التطبيق للمشاركة.
4. في Firebase: **Authentication ← Settings ← Authorized domains** ← **Add domain** ← أضف `<اسم-حسابك>.github.io`.

## الجزء ١٠: تشغيل الإشعارات المجدولة

- ملف `.github/workflows/reminders.yml` يعمل تلقائياً كل ١٥ دقيقة بعد الرفع.
- للتجربة: **Actions ← Rajab reminders ← Run workflow**، ثم افتح السجل وتأكد أنه يطبع `subscribers: … sent: …`.
- ملاحظة: GitHub قد يؤخر التشغيل المجدول أحياناً ١٠–١٥ دقيقة، لذا قد يصل التذكير متأخراً قليلاً عن الوقت المحدد.

---

## إضافة التطبيق للشاشة الرئيسية

- **أندرويد (Chrome):** افتح الرابط ← قائمة ⋮ ← **إضافة إلى الشاشة الرئيسية / تثبيت التطبيق**.
- **آيفون (Safari):** افتح الرابط ← زر المشاركة ⬆️ ← **إضافة إلى الشاشة الرئيسية**. ثم افتح التطبيق من الأيقونة وفعّل الإشعارات من الإعدادات (يتطلب iOS 16.4 أو أحدث).

## التشغيل على جهازك للتجربة

```
npm run dev
```
ثم افتح الرابط الظاهر (مثل http://localhost:5173). ولتجربته على هاتفك في نفس شبكة الواي فاي استخدم رابط `Network` الظاهر.
