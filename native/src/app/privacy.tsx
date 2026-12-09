import React from 'react';
import { Linking, Pressable, ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useTheme } from '../lib/theme';
import { SUPPORT_EMAIL, SUPPORT_WHATSAPP } from '../lib/config';
import { Card, T } from '../components/ui';

/** سياسة خصوصية التطبيق — مضمّنة داخل التطبيق (تشتغل بدون إنترنت ومطابقة لبيانات الخصوصية في App Store). */
export const PRIVACY_UPDATED = '9 ديسمبر 2026';

type Sec = { icon: keyof typeof Ionicons.glyphMap; title: string; body?: string[]; list?: string[]; after?: string; del?: boolean };

const AR: Sec[] = [
  {
    icon: 'information-circle-outline',
    title: 'مقدمة',
    body: ['توضح هذه السياسة كيف يجمع تطبيق فاستر فولو (Faster Follow) بياناتك ويستخدمها ويحميها. باستخدامك التطبيق فإنك توافق على هذه السياسة.'],
  },
  {
    icon: 'person-circle-outline',
    title: 'البيانات اللي نجمعها',
    list: [
      'بيانات الحساب: الاسم، رقم الجوال، البريد الإلكتروني — عند التسجيل أو الدخول برمز التحقق.',
      'بيانات الطلب: الخدمة أو المنتج، الكمية، ورابط أو اسم المستخدم العام للحساب اللي تبي نقدّم له الخدمة، وأي ملاحظات تكتبها مع الطلب.',
      'سجل الطلبات وحالتها والمبالغ المدفوعة (بدون بيانات البطاقة).',
      'محتوى السلة.',
      'مراسلاتك مع الدعم الفني عبر الواتساب أو البريد.',
    ],
  },
  {
    icon: 'close-circle-outline',
    title: 'اللي ما نجمعه',
    list: [
      'ما نطلب ولا نحفظ كلمات مرور حساباتك على منصات التواصل — خدماتنا تحتاج الرابط أو اسم المستخدم العام فقط.',
      'ما نحفظ بيانات بطاقتك؛ الدفع يتم عبر Apple Pay وبوابات دفع مرخّصة تعالج البيانات مباشرة.',
      'التطبيق ما يوصل لموقعك الجغرافي أو جهات الاتصال أو الكاميرا أو الصور أو الميكروفون.',
    ],
  },
  {
    icon: 'eye-off-outline',
    title: 'بدون تتبع وبدون إعلانات',
    body: [
      'التطبيق ما يتتبعك عبر تطبيقات أو مواقع شركات ثانية، وما فيه أدوات إعلانات أو تحليلات من أطراف ثالثة، وما نشارك بياناتك مع وسطاء البيانات.',
      'يحفظ التطبيق على جهازك فقط اللي يحتاجه للتشغيل: جلسة الدخول في التخزين الآمن للجهاز، والسلة، ووضع العرض (داكن/فاتح).',
    ],
  },
  {
    icon: 'construct-outline',
    title: 'كيف نستخدم بياناتك',
    list: [
      'إنشاء حسابك وتسجيل دخولك والتحقق منه برمز يوصلك على جوالك أو بريدك.',
      'تنفيذ طلباتك وتسليم المنتجات الرقمية (الحسابات والأكواد والاشتراكات) ومتابعة حالتها.',
      'إرسال رسائل تخص طلبك عبر الواتساب أو البريد، مثل رابط استلام المنتج الرقمي.',
      'الدعم الفني وحل المشاكل.',
      'منع الاحتيال وحماية المتجر والعملاء والالتزام بالأنظمة.',
    ],
    after: 'ما نبيع بياناتك الشخصية لأي جهة.',
  },
  {
    icon: 'share-social-outline',
    title: 'مع من نشارك بياناتك',
    body: ['نشارك أقل قدر لازم فقط مع:'],
    list: [
      'منصة التجارة الإلكترونية والاستضافة اللي يعمل عليها المتجر، لحفظ الحسابات والطلبات.',
      'بوابات الدفع (Apple Pay وبوابات البطاقات المرخّصة) لإتمام الدفع.',
      'مزودي تنفيذ الخدمات: يوصلهم الرابط أو اسم المستخدم العام والكمية فقط — بدون اسمك أو رقمك أو بريدك.',
      'خدمات الرسائل (واتساب للأعمال من Meta والبريد الإلكتروني) لإرسال رموز التحقق ورسائل الطلبات.',
      'الجهات الرسمية عند وجود طلب نظامي ملزم.',
    ],
  },
  {
    icon: 'trash-outline',
    title: 'حفظ البيانات وحذف الحساب',
    body: [
      'نحتفظ ببياناتك طول ما حسابك فعّال أو حسب الحاجة لتقديم الخدمة والالتزامات النظامية.',
      'تقدر تحذف حسابك من داخل التطبيق: الحساب ← حذف الحساب، أو بمراسلتنا. بعد الحذف نزيل بياناتك الشخصية، إلا اللي يلزمنا النظام نحتفظ فيه (مثل سجلات الفواتير) للمدة المطلوبة.',
    ],
    del: true,
  },
  {
    icon: 'hand-left-outline',
    title: 'حقوقك',
    body: ['وفق نظام حماية البيانات الشخصية في المملكة العربية السعودية، لك الحق في:'],
    list: ['معرفة بياناتك اللي عندنا والحصول على نسخة منها.', 'تصحيح أو تحديث بياناتك.', 'طلب حذف بياناتك.', 'إيقاف الرسائل التسويقية في أي وقت.'],
  },
  {
    icon: 'lock-closed-outline',
    title: 'حماية البيانات',
    body: [
      'كل اتصالات التطبيق مشفّرة (HTTPS)، وجلسة الدخول محفوظة في التخزين الآمن للجهاز، والوصول لبيانات العملاء محصور على الموظفين المخوّلين.',
      'لا تشارك رموز التحقق أو بيانات المنتجات الرقمية اللي تستلمها مع أي شخص — فريقنا ما يطلب منك رموز.',
    ],
  },
  {
    icon: 'happy-outline',
    title: 'خصوصية الأطفال',
    body: ['خدماتنا غير موجّهة للأطفال دون 13 سنة، وما نجمع بياناتهم عن قصد. إذا عرفت إن طفل أعطانا بياناته تواصل معنا ونحذفها.'],
  },
  {
    icon: 'refresh-outline',
    title: 'التعديلات على السياسة',
    body: ['ممكن نحدّث هذه السياسة من وقت لآخر، ونوضح تاريخ آخر تحديث أعلى الصفحة. استمرارك في استخدام التطبيق بعد التحديث يعني موافقتك عليها.'],
  },
];

const EN = [
  'Faster Follow collects only what it needs to run your account and orders: name, mobile number and email; order details (service, quantity and the public profile/post link or username to deliver to); order history and payment status; and your support messages.',
  'We never ask for or store social media passwords, and never store card details — payments are processed by Apple Pay and licensed payment providers. The app does not access location, contacts, camera, photos or microphone.',
  'No tracking: the app does not track you across other companies’ apps or websites, has no third-party advertising or analytics SDKs, and shares no data with data brokers. We do not sell personal data.',
  'Data is shared only as needed with our e-commerce/hosting platform, payment providers, fulfilment providers (public link/username and quantity only), messaging services (WhatsApp Business by Meta, email) and authorities where legally required.',
  'You can delete your account in the app (Account → Delete account) or by contacting us. Under the Saudi Personal Data Protection Law you may access, correct or delete your data. Not directed to children under 13.',
];

export default function Privacy() {
  const { c } = useTheme();
  const Para = ({ children }: { children: string }) => (
    <T color={c.muted} style={{ lineHeight: 25 }}>
      {children}
    </T>
  );
  return (
    <ScrollView style={{ flex: 1, backgroundColor: c.bg }} contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 48 }}>
      <View style={{ alignItems: 'center', gap: 8, paddingVertical: 8 }}>
        <View style={{ width: 56, height: 56, borderRadius: 18, backgroundColor: c.gold + '22', alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="shield-checkmark" size={28} color={c.gold} />
        </View>
        <T w="bold" size={22}>
          سياسة الخصوصية
        </T>
        <T color={c.muted} size={13}>
          آخر تحديث: {PRIVACY_UPDATED}
        </T>
      </View>

      {AR.map((s) => (
        <Card key={s.title} style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Ionicons name={s.icon} size={20} color={c.gold} />
            <T w="bold" size={16}>
              {s.title}
            </T>
          </View>
          {s.body?.map((p) => <Para key={p}>{p}</Para>)}
          {s.list?.map((li) => (
            <View key={li} style={{ flexDirection: 'row', gap: 8 }}>
              <T color={c.gold}>•</T>
              <T color={c.muted} style={{ flex: 1, lineHeight: 25 }}>
                {li}
              </T>
            </View>
          ))}
          {s.after ? (
            <T w="bold" style={{ lineHeight: 25 }}>
              {s.after}
            </T>
          ) : null}
          {s.del ? (
            <Pressable onPress={() => router.push('/delete-account')} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingTop: 2 }}>
              <Ionicons name="arrow-back" size={16} color={c.gold} />
              <T color={c.gold} w="bold">
                حذف الحساب
              </T>
            </Pressable>
          ) : null}
        </Card>
      ))}

      <Card style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Ionicons name="chatbubbles-outline" size={20} color={c.gold} />
          <T w="bold" size={16}>
            تواصل معنا
          </T>
        </View>
        <Pressable onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Ionicons name="mail-outline" size={18} color={c.muted} />
          <T color={c.gold}>{SUPPORT_EMAIL}</T>
        </Pressable>
        <Pressable onPress={() => Linking.openURL(`https://wa.me/${SUPPORT_WHATSAPP}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Ionicons name="logo-whatsapp" size={18} color={c.muted} />
          <T color={c.gold}>واتساب الدعم الفني</T>
        </Pressable>
      </Card>

      <Card style={{ gap: 8 }}>
        <T w="bold" size={16} style={{ textAlign: 'left', writingDirection: 'ltr' }}>
          Privacy Policy (English)
        </T>
        {EN.map((p) => (
          <T key={p} color={c.muted} size={13} style={{ lineHeight: 21, textAlign: 'left', writingDirection: 'ltr' }}>
            {p}
          </T>
        ))}
        <T color={c.muted} size={13} style={{ lineHeight: 21, textAlign: 'left', writingDirection: 'ltr' }}>
          Contact: {SUPPORT_EMAIL}
        </T>
      </Card>
    </ScrollView>
  );
}
