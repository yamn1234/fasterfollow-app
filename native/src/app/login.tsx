import React, { useEffect, useRef, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Image } from 'expo-image';
import { T, Button } from '../components/ui';
import { font, useTheme } from '../lib/theme';
import { useAuth } from '../lib/store';
import * as api from '../lib/api';

type Step = 'id' | 'code' | 'register';

function tokenFrom(r: any): string | null {
  const d = r?.data ?? r;
  const t = d?.token ?? d?.access_token ?? d?.data?.token;
  return typeof t === 'string' ? t : t?.access_token ?? t?.token ?? null;
}

export default function Login() {
  const { c } = useTheme();
  const { signIn } = useAuth();
  const [type, setType] = useState<api.LoginType>('email');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [first, setFirst] = useState('');
  const [last, setLast] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [step, setStep] = useState<Step>('id');
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(0);
  const codeRef = useRef<any>(null);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const normPhone = (p: string) => p.replace(/\D/g, '').replace(/^(00966|966)/, '').replace(/^0/, '');
  const ident = () => (type === 'email' ? { email: email.trim() } : { phone: normPhone(phone), country_code: 'SA' });

  const input = {
    height: 52,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.card,
    color: c.text,
    paddingHorizontal: 16,
    fontFamily: font.semibold,
    fontSize: 16,
  } as const;

  const send = async () => {
    if (type === 'email' && !/^\S+@\S+\.\S+$/.test(email.trim())) return Alert.alert('تنبيه', 'اكتب بريدك الإلكتروني صحيح');
    if (type === 'mobile' && normPhone(phone).length !== 9) return Alert.alert('تنبيه', 'اكتب رقم جوالك السعودي، مثال: 5xxxxxxxx');
    setBusy(true);
    try {
      await api.sendCode(type, ident());
      setStep('code');
      setWait(30);
      setTimeout(() => codeRef.current?.focus(), 300);
    } catch (e: any) {
      Alert.alert('ما وصل الرمز', e.message);
    } finally {
      setBusy(false);
    }
  };

  const finish = async (token: string) => {
    await signIn(token);
    router.back();
  };

  const verify = async () => {
    if (code.trim().length < 4) return;
    setBusy(true);
    try {
      const r = await api.verifyCode(type, ident(), code.trim());
      const t = tokenFrom(r);
      if (t) return await finish(t);
      setStep('register');
    } catch (e: any) {
      Alert.alert('الرمز غير صحيح', e.message);
    } finally {
      setBusy(false);
    }
  };

  const register = async () => {
    if (!first.trim() || !last.trim()) return Alert.alert('تنبيه', 'اكتب اسمك الأول والأخير');
    const ph = type === 'mobile' ? normPhone(phone) : normPhone(regPhone);
    if (ph.length !== 9) return Alert.alert('تنبيه', 'اكتب رقم جوالك، مثال: 5xxxxxxxx');
    setBusy(true);
    try {
      const r = await api.register({
        first_name: first.trim(),
        last_name: last.trim(),
        phone: ph,
        country_code: 'SA',
        ...(type === 'email' ? { email: email.trim() } : {}),
        code: code.trim(),
        verified_by: type,
      });
      const t = tokenFrom(r);
      if (!t) throw new Error('ما اكتمل التسجيل، جرّب مرة ثانية');
      await finish(t);
    } catch (e: any) {
      Alert.alert('ما اكتمل التسجيل', e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }} keyboardShouldPersistTaps="handled">
        <View style={{ alignItems: 'center', marginVertical: 8 }}>
          <Image source={require('../../assets/logo.png')} style={{ width: 90, height: 72 }} contentFit="contain" />
        </View>

        {step === 'id' ? (
          <>
            <View style={{ flexDirection: 'row', backgroundColor: c.card, borderRadius: 14, padding: 4 }}>
              {(['email', 'mobile'] as const).map((k) => (
                <Pressable key={k} onPress={() => setType(k)} style={{ flex: 1, height: 42, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: type === k ? c.gold : 'transparent' }}>
                  <T w="bold" color={type === k ? c.goldText : c.muted}>
                    {k === 'email' ? 'البريد الإلكتروني' : 'رقم الجوال'}
                  </T>
                </Pressable>
              ))}
            </View>
            {type === 'email' ? (
              <TextInput value={email} onChangeText={setEmail} placeholder="name@example.com" placeholderTextColor={c.muted} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="emailAddress" style={[input, { textAlign: 'left' }]} />
            ) : (
              <View style={{ flexDirection: 'row-reverse', gap: 8 }}>
                <View style={[input, { justifyContent: 'center', paddingHorizontal: 12 }]}>
                  <T w="bold">+966</T>
                </View>
                <TextInput value={phone} onChangeText={setPhone} placeholder="5xxxxxxxx" placeholderTextColor={c.muted} keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" style={[input, { flex: 1, textAlign: 'left' }]} />
              </View>
            )}
            {type === 'mobile' ? (
              <T size={12} color={c.muted}>
                رسالة الرمز توصل للأرقام السعودية. لو رقمك من دولة ثانية، ادخل بالبريد الإلكتروني.
              </T>
            ) : null}
            <Button title="أرسل رمز التحقق" onPress={send} loading={busy} />
          </>
        ) : step === 'code' ? (
          <>
            <T w="bold" size={18} style={{ textAlign: 'center' }}>
              اكتب رمز التحقق
            </T>
            <T color={c.muted} style={{ textAlign: 'center' }}>
              أرسلنا الرمز إلى {type === 'email' ? email.trim() : `+966${normPhone(phone)}`}
            </T>
            <TextInput
              ref={codeRef}
              value={code}
              onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, 6))}
              keyboardType="number-pad"
              textContentType="oneTimeCode"
              autoComplete="one-time-code"
              placeholder="••••"
              placeholderTextColor={c.muted}
              style={[input, { textAlign: 'center', fontSize: 26, letterSpacing: 10, height: 62 }]}
            />
            <Button title="تأكيد" onPress={verify} loading={busy} disabled={code.length < 4} />
            <Pressable disabled={wait > 0 || busy} onPress={send} style={{ alignItems: 'center', padding: 8 }}>
              <T w="semibold" color={wait > 0 ? c.muted : c.gold}>
                {wait > 0 ? `إعادة الإرسال بعد ${wait} ث` : 'إعادة إرسال الرمز'}
              </T>
            </Pressable>
            <Pressable onPress={() => { setStep('id'); setCode(''); }} style={{ alignItems: 'center' }}>
              <T color={c.muted}>تغيير {type === 'email' ? 'البريد' : 'الرقم'}</T>
            </Pressable>
          </>
        ) : (
          <>
            <T w="bold" size={18} style={{ textAlign: 'center' }}>
              أهلاً فيك! كمّل بياناتك
            </T>
            <TextInput value={first} onChangeText={setFirst} placeholder="الاسم الأول" placeholderTextColor={c.muted} textContentType="givenName" style={[input, { textAlign: 'right' }]} />
            <TextInput value={last} onChangeText={setLast} placeholder="اسم العائلة" placeholderTextColor={c.muted} textContentType="familyName" style={[input, { textAlign: 'right' }]} />
            {type === 'email' ? (
              <View style={{ flexDirection: 'row-reverse', gap: 8 }}>
                <View style={[input, { justifyContent: 'center', paddingHorizontal: 12 }]}>
                  <T w="bold">+966</T>
                </View>
                <TextInput value={regPhone} onChangeText={setRegPhone} placeholder="رقم الجوال 5xxxxxxxx" placeholderTextColor={c.muted} keyboardType="phone-pad" style={[input, { flex: 1, textAlign: 'left' }]} />
              </View>
            ) : null}
            <Button title="إنشاء الحساب" onPress={register} loading={busy} />
          </>
        )}
        <T size={12} color={c.muted} style={{ textAlign: 'center', marginTop: 8 }}>
          بتسجيلك توافق على شروط الاستخدام وسياسة الخصوصية لفاستر فولو.
        </T>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
