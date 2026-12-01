import React, { useRef, useState } from 'react';
import { ActivityIndicator, Alert, View } from 'react-native';
import { router } from 'expo-router';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import { useTheme } from '../lib/theme';
import { useAuth } from '../lib/store';
import { T } from '../components/ui';

/**
 * Mobile-number login exactly like the website: Salla's own login window (accounts.salla.com)
 * sends the SMS code. Once the customer is in, the page holds a token and we hand it to the app.
 */
const BRIDGE = `(function(){
  var sent=false, opened=0;
  setTimeout(function(){try{window.ReactNativeWebView.postMessage(JSON.stringify({diag:[innerWidth,innerHeight,document.body?document.body.innerText.length:-1,!!window.salla, window.salla&&salla.config?salla.config.isGuest():null, !!document.querySelector('salla-login-modal')]}))}catch(e){}},5000);
  function tick(){
    try{
      if(window.salla && salla.storage && salla.config){
        var t=salla.storage.get('token');
        if(!sent && t && !salla.config.isGuest()){ sent=true; window.ReactNativeWebView.postMessage(JSON.stringify({token:t})); return; }
        var modal=document.querySelector('salla-login-modal iframe');
        if(salla.config.isGuest() && !modal && Date.now()-opened>4000 && salla.event){ opened=Date.now(); salla.event.dispatch('login::open'); }
      }
    }catch(e){}
    setTimeout(tick,600);
  }
  tick();
})(); true;`;

export default function WebLogin() {
  const { c } = useTheme();
  const { signIn } = useAuth();
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState<string | null>(null);
  const [key, setKey] = useState(0);
  const done = useRef(false);

  const onMessage = async (e: WebViewMessageEvent) => {
    if (done.current) return;
    try {
      const msg = JSON.parse(e.nativeEvent.data || '{}');
      if (msg.diag) return console.log('[weblogin] diag', JSON.stringify(msg.diag));
      const { token } = msg;
      if (typeof token !== 'string' || token.length < 20) return;
      done.current = true;
      await signIn(token);
      router.back();
    } catch {
      done.current = false;
      Alert.alert('ما اكتمل الدخول', 'جرّب مرة ثانية');
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <WebView
        key={key}
        onError={(e) => {
          console.log('[weblogin] error', e.nativeEvent.code, e.nativeEvent.description, e.nativeEvent.url);
          setFailed(e.nativeEvent.description || 'error');
        }}
        onHttpError={(e) => console.log('[weblogin] http', e.nativeEvent.statusCode, e.nativeEvent.url)}
        onLoadStart={(e) => console.log('[weblogin] start', e.nativeEvent.url)}
        onRenderProcessGone={() => setKey((k) => k + 1)}
        onContentProcessDidTerminate={() => setKey((k) => k + 1)}
        source={{ uri: 'https://fasterfollow.com/' }}
        incognito
        injectedJavaScript={BRIDGE}
        onMessage={onMessage}
        onLoadEnd={(e) => {
          console.log('[weblogin] end', e.nativeEvent.url, e.nativeEvent.title);
          setLoading(false);
        }}
        javaScriptEnabled
        domStorageEnabled
        originWhitelist={['https://*']}
        setSupportMultipleWindows={false}
        androidLayerType="hardware"
        style={{ flex: 1, backgroundColor: c.bg }}
        containerStyle={{ flex: 1 }}
      />
      {failed ? (
        <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: c.bg, gap: 14, padding: 24 }}>
          <T color={c.muted} style={{ textAlign: 'center' }}>ما قدرنا نفتح صفحة الدخول. تأكد من الإنترنت وجرّب مرة ثانية.</T>
          <T w="bold" color={c.gold} onPress={() => { setFailed(null); setLoading(true); setKey((k) => k + 1); }}>إعادة المحاولة</T>
        </View>
      ) : null}
      {loading ? (
        <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: c.bg, gap: 12 }}>
          <ActivityIndicator color={c.gold} size="large" />
          <T color={c.muted}>نجهّز لك صفحة الدخول…</T>
        </View>
      ) : null}
    </View>
  );
}
