# فاستر فولو — التطبيق الأصلي (iOS + Android)

تطبيق React Native (Expo SDK 58) بشاشات أصلية بالكامل. البيانات تجي مباشرة من متجر سلة (Salla Storefront API).
الصفحة الوحيدة اللي تفتح كصفحة ويب هي **صفحة الدفع** حق سلة (بطاقات، مدى، Apple Pay).

## الشاشات
- الرئيسية: المنصات، كود الخصم FA10، الأكثر طلباً
- الخدمات: كل الأقسام (المنصات أولاً)
- القسم: بطاقة المنصة + «اختر الخدمة» + كل الخدمات
- الخدمة: الصور، اختيار الباقة بالسعر الكامل، حقول الرابط/اليوزر، الكمية، التفاصيل
- السلة: تعديل الكمية، حذف، كود خصم، إتمام الطلب
- الدفع: صفحة سلة الآمنة داخل التطبيق (Apple Pay شغال لأن التطبيق ما يحقن أي سكربت فيها)
- الدخول: رمز تحقق على البريد أو الجوال + إنشاء حساب
- حسابي: طلباتي، تفاصيل الطلب، الدعم (واتساب/بريد)، الوضع الداكن/الفاتح، السياسات، تسجيل الخروج، **حذف الحساب** (مطلوب من آبل وجوجل)
- البحث

## التشغيل محلياً
```bash
npm ci
npx expo prebuild           # يولّد مجلدي ios و android
npx expo run:ios            # أو: npx expo run:android
```

## البناء للنشر
**أندرويد (Google Play):** ملف `fasterfollow-v3.aab` المرفق موقّع بمفتاح الرفع (نفس مفتاح النسخة السابقة).
لإعادة البناء: `npx expo prebuild -p android && cd android && ./gradlew bundleRelease` ثم وقّع الملف بمفتاح الرفع `keys/upload.jks`.

**آيفون (App Store):** يحتاج ماك عليه Xcode 26 أو أحدث:
```bash
npm ci
npx expo prebuild -p ios
open ios/*.xcworkspace
```
في Xcode: Signing & Capabilities ← اختر الـ Team ← Product ← Archive ← Distribute App.
أو بدون ماك: `npx eas-cli build -p ios` (حساب Expo مجاني) أو Codemagic.

- Bundle ID / Package: `com.fasterfollow.app`
- الإصدار: 3.0.0 (Android versionCode 4، iOS build 3)

## الاختبارات
- `npx tsc --noEmit` — فحص الأنواع
- `npx tsx tests/api-contract.ts` — اختبار حي على متجر سلة (الأقسام، المنتجات، البحث، السلة، الأسعار، رابط الدفع)
- `e2e/flow.yaml` — اختبار Maestro كامل (الرئيسية ← القسم ← الخدمات ← الخدمة ← السلة ← الدخول ← حسابي ← البحث)
- GitHub Actions (`.github/workflows/native.yml`) يشغّل كل هذا على محاكي أندرويد وآيفون مع كل تحديث.

## ملاحظات
- رقم المتجر في سلة: `src/lib/config.ts`
- المنصات وترتيبها وألوانها: `src/lib/platforms.ts`
- السلة للزائر تنحفظ على الجهاز وتنبني من جديد لو انتهت جلسة سلة.
