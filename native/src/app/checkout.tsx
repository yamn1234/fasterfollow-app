import React, { useEffect, useRef, useState } from 'react';
import * as api from '../lib/api';
import { ActivityIndicator, Alert, Linking, Pressable, View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { WebView, WebViewNavigation } from 'react-native-webview';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../lib/theme';
import { useCart } from '../lib/store';
import { T } from '../components/ui';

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
  const done = useRef(false);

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
      <WebView
        source={{ uri: String(url) }}
        enableApplePay
        sharedCookiesEnabled
        thirdPartyCookiesEnabled
        setSupportMultipleWindows={false}
        javaScriptCanOpenWindowsAutomatically
        originWhitelist={['https://*', 'http://*']}
        startInLoadingState
        onLoadEnd={() => setLoading(false)}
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
        renderLoading={() => (
          <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: c.bg }}>
            <ActivityIndicator color={c.gold} size="large" />
            <T color={c.muted} style={{ marginTop: 12 }}>
              نجهز لك صفحة الدفع الآمنة…
            </T>
          </View>
        )}
        style={{ flex: 1, backgroundColor: c.bg, opacity: loading ? 0.99 : 1 }}
      />
    </View>
  );
}
