# دليل بناء نسختي APK لتطبيق أم القرى كورة (المستخدمين + الأدمن)

يتوفر تطبيق **أم القرى كورة** بهويتين منفصلتين متصلتين بنفس قاعدة بيانات Firestore:
- **نسخة المستخدمين**: `/?app=user` (المعرّف: `com.ummalqura.koora.user`)
- **نسخة الأدمن**: `/?app=admin` (المعرّف: `com.ummalqura.koora.admin`)

## الطريقة الأولى (الأسرع — PWABuilder)
1. افتح موقع `https://www.pwabuilder.com`.
2. أدخل رابط نسخة المستخدمين ثم اختر **Package for Stores → Android** لتحميل ملف APK للمستخدمين.
3. كرر الخطوة لرابط نسخة الأدمن (`/?app=admin`) لتحميل ملف APK مستقل للإدارة.

## الطريقة الثانية (Capacitor + Android Studio)
1. انسخ `packaging/capacitor.user.config.json` إلى الجذر باسم `capacitor.config.json`.
2. نفّذ الأوامر:
   ```bash
   npm install @capacitor/core @capacitor/cli @capacitor/android
   npm run build
   npx cap add android
   npx cap sync
   npx cap open android
   ```
3. من Android Studio اختر **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
4. كرر الخطوات مع `packaging/capacitor.admin.config.json` لبناء APK الأدمن بمعرّف واسم مستقل.
