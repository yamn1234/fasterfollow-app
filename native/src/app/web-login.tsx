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
  const done = useRef(false);

  const onMessage = async (e: WebViewMessageEvent) => {
    if (done.current) return;
    try {
      const { token } = JSON.parse(e.nativeEvent.data || '{}');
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
        source={{ uri: 'https://fasterfollow.com/' }}
        incognito
        injectedJavaScript={BRIDGE}
        onMessage={onMessage}
        onLoadEnd={() => setLoading(false)}
        originWhitelist={['https://*']}
        setSupportMultipleWindows={false}
        style={{ flex: 1, backgroundColor: c.bg }}
      />
      {loading ? (
        <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: c.bg, gap: 12 }}>
          <ActivityIndicator color={c.gold} size="large" />
          <T color={c.muted}>نجهّز لك صفحة الدخول…</T>
        </View>
      ) : null}
    </View>
  );
}
