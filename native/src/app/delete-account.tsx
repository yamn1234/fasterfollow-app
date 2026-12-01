import React, { useState } from 'react';
import { Alert, Linking, ScrollView, TextInput } from 'react-native';
import { router } from 'expo-router';
import { T, Button, Card } from '../components/ui';
import { font, useTheme } from '../lib/theme';
import { useAuth } from '../lib/store';
import { SUPPORT_EMAIL } from '../lib/config';
import * as api from '../lib/api';

export default function DeleteAccount() {
  const { c } = useTheme();
  const { user, signOut } = useAuth();
  const [step, setStep] = useState<'info' | 'code' | 'done'>('info');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const channel = user?.email ? 'email' : 'mobile';

  const fallback = () =>
    Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('طلب حذف حساب')}&body=${encodeURIComponent(`أرغب بحذف حسابي وبياناتي.\n${user?.email ?? ''} ${user?.mobile ?? ''}`)}`);

  const start = async () => {
    setBusy(true);
    try {
      await api.request('account/data-request', { method: 'POST', form: { request_type: 'delete_account', type: channel } });
      setStep('code');
    } catch (e: any) {
      Alert.alert('ما قدرنا نبدأ الطلب', `${e.message}\n\nتقدر ترسل طلب الحذف لفريق الدعم وننفذه لك.`, [
        { text: 'إلغاء', style: 'cancel' },
        { text: 'إرسال للدعم', onPress: fallback },
      ]);
    } finally {
      setBusy(false);
    }
  };

  const confirm = async () => {
    setBusy(true);
    try {
      await api.request('account/data-request/verify', { method: 'POST', form: { request_type: 'delete_account', type: channel, code: code.trim() } });
      setStep('done');
      await signOut();
    } catch (e: any) {
      Alert.alert('الرمز غير صحيح', e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={{ padding: 16, gap: 14 }}>
      {step === 'done' ? (
        <Card style={{ gap: 10 }}>
          <T w="bold" size={17}>
            وصلنا طلب حذف حسابك
          </T>
          <T color={c.muted}>بنحذف حسابك وبياناتك حسب سياسة الخصوصية، وتم تسجيل خروجك من التطبيق.</T>
          <Button title="تم" onPress={() => router.navigate('/')} />
        </Card>
      ) : (
        <>
          <Card style={{ gap: 10 }}>
            <T w="bold" size={17} color={c.danger}>
              حذف الحساب نهائياً
            </T>
            <T color={c.muted} style={{ lineHeight: 24 }}>
              بيتم حذف حسابك وبياناتك الشخصية وسجل طلباتك من المتجر، وما تقدر ترجعها بعد الحذف. الطلبات اللي تحت التنفيذ تكمل عادي.
            </T>
          </Card>
          {step === 'info' ? (
            <Button title="أرسل رمز التأكيد" variant="danger" onPress={start} loading={busy} />
          ) : (
            <>
              <T>اكتب الرمز اللي وصلك على {channel === 'email' ? 'بريدك' : 'جوالك'}:</T>
              <TextInput
                value={code}
                onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, 6))}
                keyboardType="number-pad"
                textContentType="oneTimeCode"
                style={{ height: 58, borderRadius: 14, borderWidth: 1, borderColor: c.border, backgroundColor: c.card, color: c.text, fontFamily: font.bold, fontSize: 24, textAlign: 'center', letterSpacing: 8 }}
              />
              <Button title="تأكيد حذف الحساب" variant="danger" onPress={confirm} loading={busy} disabled={code.length < 4} />
            </>
          )}
          <Button title="أرسل الطلب لفريق الدعم بدلاً من ذلك" variant="ghost" onPress={fallback} />
        </>
      )}
    </ScrollView>
  );
}
