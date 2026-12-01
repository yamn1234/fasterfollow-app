import React, { useEffect, useRef, useState } from 'react';
import * as api from '../lib/api';
import { ActivityIndicator, Alert, Linking, Pressable, View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { WebView, WebViewNavigation } from 'react-native-webview';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../lib/theme';
import { useCart } from '../lib/store';
import { T } from '../components/ui';
import { isFailed } from '../lib/checkout-urls';

/** The only web page in the app: Salla's secure payment page (cards, Apple Pay, mada). */
const EXTERNAL = /^(tel:|mailto:|sms:|whatsapp:|intent:|market:|itms-apps:)|\/\/(wa\.me|api\.whatsapp\.com|apps\.apple\.com|play\.google\.com)\//i;

function isDone(url: string) {
  try {
    const u = new URL(url);
    if (!/fasterfollow\.com$/i.test(u.hostname)) return false;
    const p = decodeURIComponent(u.pathname);
    return /thank|success|order-completed|\/orders?\/\d+|payment\/(success|done)/i.test(p) && !/checkout/i.test(p);
  } catch {
    return false;
  }
}

export default function Checkout() {
  const { url } = useLocalSearchParams<{ url: string }>();
  const { c } = useTheme();
  const { reset, cartId, reload } = useCart();

  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState(0);
  const [problem, setProblem] = useState<null | 'failed' | 'stuck'>(null);
  const [attempt, setAttempt] = useState(0);
  const done = useRef(false);
  const stuckTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // A page that keeps spinning is never reloaded automatically (repeated hits look like spam
  // to the payment gateway); after 25s the shopper gets a clear choice instead.
  const watch = (on: boolean) => {
    if (stuckTimer.current) clearTimeout(stuckTimer.current);
    stuckTimer.current = on ? setTimeout(() => setProblem((p) => p ?? 'stuck'), 25000) : null;
  };
  useEffect(() => () => watch(false), []);

  const finish = async () => {
    if (done.current) return;
    done.current = true;
    await reset();
    router.dismissAll();
    router.navigate('/account');
    router.push('/orders');
    Alert.alert('شكراً لطلبك', 'وصلنا طلبك وتقدر تتابعه من «طلباتي».');
  };

  // Leaving the payment page: if Salla already turned the cart into an order, empty ours too
  // (otherwise the app would rebuild the paid items into a new cart).
  useEffect(() => {
    const id = cartId;
    return () => {
      if (!id || done.current) return;
      api
        .cartStatus(id)
        .then((s) => (s && s.active === false ? reset() : reload()))
        .catch((e: any) => (e?.status === 404 || e?.status === 410 ? reset() : undefined));
    };
  }, [cartId, reset, reload]);

  const onNav = (n: WebViewNavigation) => {
    if (isDone(n.url)) finish();
    else if (isFailed(n.url)) {
      watch(false);
      setProblem('failed');
    }
  };

  const retry = () => {
    setProblem(null);
    setLoading(true);
    setProgress(0);
    setAttempt((a) => a + 1);
  };

  const close = () =>
    Alert.alert('إلغاء الدفع؟', 'تقدر ترجع للسلة وتكمل الدفع في أي وقت.', [
      { text: 'متابعة الدفع', style: 'cancel' },
      { text: 'رجوع للسلة', onPress: () => router.back() },
    ]);

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack.Screen
        options={{
          headerLeft: () => null,
          headerRight: () => (
            <Pressable onPress={close} hitSlop={12} accessibilityLabel="إغلاق">
              <Ionicons name="close" size={26} color={c.text} />
            </Pressable>
          ),
        }}
      />
      {loading && progress < 1 ? <View style={{ height: 3, width: `${Math.max(8, progress * 100)}%`, backgroundColor: c.gold }} /> : null}
      <WebView
        key={attempt}
        source={{ uri: String(url) }}
        onLoadStart={() => {
          setLoading(true);
          watch(true);
        }}
        onLoadProgress={(e) => setProgress(e.nativeEvent.progress)}
        onError={() => {
          watch(false);
          setProblem('stuck');
        }}
        enableApplePay
        sharedCookiesEnabled
        thirdPartyCookiesEnabled
        setSupportMultipleWindows={false}
        javaScriptCanOpenWindowsAutomatically
        originWhitelist={['https://*', 'http://*']}
        onLoadEnd={() => {
          setLoading(false);
          watch(false);
        }}
        onNavigationStateChange={onNav}
        onShouldStartLoadWithRequest={(r) => {
          if (EXTERNAL.test(r.url)) {
            Linking.openURL(r.url).catch(() => {});
            return false;
          }
          if (isDone(r.url)) {
            finish();
            return false;
          }
          return true;
        }}
        style={{ flex: 1, backgroundColor: c.bg, opacity: loading ? 0.99 : 1 }}
      />
      {loading && progress < 0.3 && !problem ? (
        <View pointerEvents="none" style={{ position: 'absolute', top: 3, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: c.bg }}>
          <ActivityIndicator color={c.gold} size="large" />
          <T color={c.muted} style={{ marginTop: 12 }}>
            نجهز لك صفحة الدفع الآمنة…
          </T>
        </View>
      ) : null}
      {problem ? (
        <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: c.bg, padding: 28, gap: 14 }}>
          <Ionicons name={problem === 'failed' ? 'close-circle' : 'time-outline'} size={64} color={problem === 'failed' ? c.danger : c.gold} />
          <T w="bold" size={19} style={{ textAlign: 'center' }}>
            {problem === 'failed' ? 'ما اكتمل الدفع' : 'صفحة الدفع تأخرت'}
          </T>
          <T color={c.muted} style={{ textAlign: 'center', lineHeight: 24 }}>
            {problem === 'failed'
              ? 'طلبك محفوظ في السلة، وتقدر تحاول مرة ثانية أو بطريقة دفع ثانية.'
              : 'الاتصال بطيء. طلبك محفوظ في السلة، تقدر تحاول مرة ثانية أو ترجع للسلة.'}
          </T>
          <Pressable onPress={retry} style={{ marginTop: 6, backgroundColor: c.gold, borderRadius: 14, paddingVertical: 14, paddingHorizontal: 28, minWidth: 220, alignItems: 'center' }}>
            <T w="bold" color={c.goldText}>حاول مرة ثانية</T>
          </Pressable>
          <Pressable onPress={() => router.back()} style={{ borderRadius: 14, paddingVertical: 14, paddingHorizontal: 28, minWidth: 220, alignItems: 'center', borderWidth: 1, borderColor: c.border }}>
            <T w="bold">رجوع للسلة</T>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}
