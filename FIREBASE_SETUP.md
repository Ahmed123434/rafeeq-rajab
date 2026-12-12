# دليل الإعداد خطوة بخطوة

التطبيق يعمل الآن محلياً بدون أي إعداد (الأعمال، اليوميات، الصيام، الشهر).
تحتاج هذه الخطوات فقط لتفعيل **الترتيب (الليدربورد)** و**نشر التطبيق برابط** تشاركه. (أُزيلت الإشعارات من التطبيق بطلب المستخدم.)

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

---

## الجزء ٧: رفع المشروع إلى GitHub

1. أنشئ حساباً على https://github.com إن لم يكن لديك.
2. اضغط **+** ← **New repository**. الاسم: `rafeeq-rajab`. اختر **Public** (ضروري لكي يكون النشر والجدولة مجانيين بلا حدود؛ لا توجد فيه أي بيانات شخصية أو أسرار) ← Create repository.
3. ارفع ملفات المشروع (سأساعدك في هذه الخطوة بأوامر git جاهزة عندما تصل إليها، أو استخدم **uploading an existing file** في صفحة المستودع وارفع كل شيء **عدا** `node_modules` و`dist` و`.env.local`).

## الجزء ٩: النشر على GitHub Pages

1. **Settings ← Pages** ← عند **Source** اختر **GitHub Actions**.
2. تبويب **Actions** في المستودع ← **Deploy to GitHub Pages** ← **Run workflow**.
3. بعد دقيقتين يظهر الرابط: `https://<اسم-حسابك>.github.io/rafeeq-rajab/` — هذا رابط التطبيق للمشاركة.
4. في Firebase: **Authentication ← Settings ← Authorized domains** ← **Add domain** ← أضف `<اسم-حسابك>.github.io`.

---

## إضافة التطبيق للشاشة الرئيسية

- **أندرويد (Chrome):** افتح الرابط ← قائمة ⋮ ← **إضافة إلى الشاشة الرئيسية / تثبيت التطبيق**.
- **آيفون (Safari):** افتح الرابط ← زر المشاركة ⬆️ ← **إضافة إلى الشاشة الرئيسية**. ثم افتح التطبيق من الأيقونة.

## التشغيل على جهازك للتجربة

```
npm run dev
```
ثم افتح الرابط الظاهر (مثل http://localhost:5173). ولتجربته على هاتفك في نفس شبكة الواي فاي استخدم رابط `Network` الظاهر.
