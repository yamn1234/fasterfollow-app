import React from 'react';
import { Alert, Linking, Pressable, ScrollView, Switch, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import Constants from 'expo-constants';
import { Ionicons } from '@expo/vector-icons';
import { T, Button, Card } from '../../components/ui';
import { useTheme } from '../../lib/theme';
import { useAuth } from '../../lib/store';
import { PAGES, SUPPORT_EMAIL, SUPPORT_WHATSAPP } from '../../lib/config';

function Row({ icon, title, onPress, right, danger }: { icon: any; title: string; onPress?: () => void; right?: React.ReactNode; danger?: boolean }) {
  const { c } = useTheme();
  return (
    <Pressable onPress={onPress} disabled={!onPress} accessibilityRole="button" accessibilityLabel={title} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, opacity: pressed ? 0.7 : 1 })}>
      <View style={{ width: 36, height: 36, borderRadius: 11, backgroundColor: c.card2, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={icon} size={19} color={danger ? c.danger : c.gold} />
      </View>
      <T w="semibold" style={{ flex: 1 }} color={danger ? c.danger : c.text}>
        {title}
      </T>
      {right ?? (onPress ? <Ionicons name="chevron-back" size={18} color={c.muted} /> : null)}
    </Pressable>
  );
}

export default function Account() {
  const { c, mode, toggle } = useTheme();
  const { loggedIn, user, signOut } = useAuth();
  const name = [user?.first_name, user?.last_name].filter(Boolean).join(' ');

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: c.bg }}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 40 }}>
        <T w="black" size={24}>
          حسابي
        </T>
        {loggedIn ? (
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <View style={{ width: 54, height: 54, borderRadius: 27, backgroundColor: c.gold, alignItems: 'center', justifyContent: 'center' }}>
              <T w="black" size={22} color={c.goldText}>
                {(user?.first_name || 'ف').slice(0, 1)}
              </T>
            </View>
            <View style={{ flex: 1 }}>
              <T w="bold" size={17}>
                {name || 'عميل فاستر فولو'}
              </T>
              <T size={13} color={c.muted}>
                {user?.email || user?.mobile || ''}
              </T>
            </View>
          </Card>
        ) : (
          <Card style={{ gap: 12 }}>
            <T w="bold" size={17}>
              سجّل دخولك
            </T>
            <T color={c.muted}>تابع طلباتك وادفع بسرعة، وتسجيل دخولك يبقى محفوظ.</T>
            <Button title="تسجيل الدخول / إنشاء حساب" onPress={() => router.push('/login')} />
          </Card>
        )}

        <Card style={{ paddingVertical: 4 }}>
          {loggedIn ? <Row icon="receipt-outline" title="طلباتي" onPress={() => router.push('/orders')} /> : null}
          <Row icon="logo-whatsapp" title="الدعم الفني (واتساب)" onPress={() => Linking.openURL(`https://wa.me/${SUPPORT_WHATSAPP}`)} />
          <Row icon="mail-outline" title={SUPPORT_EMAIL} onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}`)} />
          <Row icon={mode === 'dark' ? 'moon' : 'sunny'} title={mode === 'dark' ? 'الوضع الداكن' : 'الوضع الفاتح'} onPress={toggle} right={<Switch testID="theme-switch" value={mode === 'dark'} onValueChange={toggle} trackColor={{ true: c.gold, false: c.border }} thumbColor="#fff" />} />
        </Card>

        <Card style={{ paddingVertical: 4 }}>
          <Row icon="shield-checkmark-outline" title="سياسة الخصوصية" onPress={() => router.push({ pathname: '/page/[id]', params: { id: PAGES.privacy, title: 'سياسة الخصوصية' } })} />
          <Row icon="document-text-outline" title="شروط الاستخدام" onPress={() => router.push({ pathname: '/page/[id]', params: { id: PAGES.terms, title: 'شروط الاستخدام' } })} />
          <Row icon="return-down-back-outline" title="سياسة الاسترجاع" onPress={() => router.push({ pathname: '/page/[id]', params: { id: PAGES.refund, title: 'سياسة الاسترجاع' } })} />
        </Card>

        {loggedIn ? (
          <Card style={{ paddingVertical: 4 }}>
            <Row
              icon="log-out-outline"
              title="تسجيل الخروج"
              onPress={() =>
                Alert.alert('تسجيل الخروج', 'متأكد تبي تسجل خروج؟', [
                  { text: 'إلغاء', style: 'cancel' },
                  { text: 'خروج', style: 'destructive', onPress: () => signOut() },
                ])
              }
            />
            <Row icon="trash-outline" title="حذف الحساب" danger onPress={() => router.push('/delete-account')} />
          </Card>
        ) : null}

        <T size={12} color={c.muted} style={{ textAlign: 'center' }}>
          فاستر فولو · الإصدار {Constants.expoConfig?.version ?? ''}
        </T>
      </ScrollView>
    </SafeAreaView>
  );
}
