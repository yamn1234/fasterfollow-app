import React, { useCallback, useState } from 'react';
import { Alert, FlatList, Pressable, RefreshControl, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect } from 'expo-router';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { T, Button, Empty, Card } from '../../components/ui';
import { font, useTheme } from '../../lib/theme';
import { useAuth, useCart } from '../../lib/store';
import { price } from '../../lib/format';
import * as api from '../../lib/api';

export default function CartScreen() {
  const { c } = useTheme();
  const { cart, cartId, reload, setQty, remove, loading, ensureCart } = useCart();
  const { loggedIn } = useAuth();
  const [coupon, setCoupon] = useState('');
  const [busy, setBusy] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload])
  );

  const items = cart?.items ?? [];
  const total = api.amount(cart?.cart_total) || items.reduce((s, i) => s + api.amount(i.price) * i.quantity, 0);
  const before = api.amount(cart?.total_before_discount);
  const hasCoupon = !!cart?.coupon?.code;

  const act = async (key: string, fn: () => Promise<any>) => {
    setBusy(key);
    try {
      await fn();
    } catch (e: any) {
      Alert.alert('تنبيه', e.message);
    } finally {
      setBusy(null);
    }
  };

  const checkout = () =>
    act('checkout', async () => {
      if (!loggedIn) {
        router.push({ pathname: '/login', params: { then: 'checkout' } });
        return;
      }
      const id = cartId ?? (await ensureCart());
      const st = await api.cartStatus(id);
      if (st.next_step?.to === 'checkout' && st.next_step.url) {
        router.push({ pathname: '/checkout', params: { url: st.next_step.url } });
      } else if (st.next_step?.to === 'login') {
        if (api.isDemo()) {
          Alert.alert('حساب المراجعة', 'هذا حساب تجريبي للمراجعة، والدفع الفعلي يحتاج حساب عميل حقيقي. باقي التطبيق يشتغل كامل بهذا الحساب.');
          return;
        }
        router.push({ pathname: '/login', params: { then: 'checkout' } });
      } else {
        await reload();
        Alert.alert('تنبيه', 'تحدثت السلة، راجعها وجرّب مرة ثانية');
      }
    });

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: c.bg }}>
      <View style={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 12 }}>
        <T w="black" size={24}>
          السلة
        </T>
      </View>
      {!items.length ? (
        <Empty
          icon="bag-handle-outline"
          title="سلتك فاضية"
          sub="تصفح الخدمات وأضف اللي يناسبك"
          action={<Button title="تصفح الخدمات" onPress={() => router.navigate('/categories')} style={{ paddingHorizontal: 28, marginTop: 8 }} />}
        />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(i) => i.id}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24, gap: 10 }}
          refreshControl={<RefreshControl tintColor={c.gold} refreshing={loading && !busy} onRefresh={reload} />}
          renderItem={({ item }) => (
            <Card style={{ flexDirection: 'row', gap: 12, padding: 12 }}>
              <Image source={item.image ? { uri: item.image } : undefined} style={{ width: 72, height: 72, borderRadius: 12, backgroundColor: c.card2 }} contentFit="cover" />
              <View style={{ flex: 1, gap: 6 }}>
                <T w="semibold" size={14} numberOfLines={2}>
                  {item.name}
                </T>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <T w="bold" color={c.gold}>
                    {price(api.amount(item.price) * item.quantity)}
                  </T>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    {!item.hide_quantity ? (
                      <>
                        <Pressable disabled={!!busy} onPress={() => act(item.id, () => setQty(item.id, item.quantity + 1))} hitSlop={8}>
                          <Ionicons name="add-circle-outline" size={24} color={c.text} />
                        </Pressable>
                        <T w="bold">{item.quantity}</T>
                        <Pressable
                          disabled={!!busy || item.quantity <= 1}
                          onPress={() => act(item.id, () => setQty(item.id, item.quantity - 1))}
                          hitSlop={8}
                        >
                          <Ionicons name="remove-circle-outline" size={24} color={item.quantity <= 1 ? c.border : c.text} />
                        </Pressable>
                      </>
                    ) : null}
                    <Pressable
                      accessibilityLabel="حذف"
                      disabled={!!busy}
                      onPress={() =>
                        Alert.alert('حذف من السلة', item.name, [
                          { text: 'إلغاء', style: 'cancel' },
                          { text: 'حذف', style: 'destructive', onPress: () => act(item.id, () => remove(item.id)) },
                        ])
                      }
                      hitSlop={8}
                      style={{ marginStart: 6 }}
                    >
                      <Ionicons name="trash-outline" size={21} color={c.danger} />
                    </Pressable>
                  </View>
                </View>
              </View>
            </Card>
          )}
          ListFooterComponent={
            <View style={{ gap: 12, marginTop: 6 }}>
              <Card style={{ flexDirection: 'row', gap: 10, alignItems: 'center', padding: 10 }}>
                <TextInput
                  value={hasCoupon ? String(cart?.coupon?.code) : coupon}
                  editable={!hasCoupon}
                  onChangeText={setCoupon}
                  placeholder="كود الخصم"
                  placeholderTextColor={c.muted}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  textAlign="right"
                  style={{ flex: 1, height: 44, color: c.text, fontFamily: font.semibold, fontSize: 15, paddingHorizontal: 8 }}
                />
                <Button
                  title={hasCoupon ? 'إزالة' : 'تطبيق'}
                  variant={hasCoupon ? 'ghost' : 'gold'}
                  loading={busy === 'coupon'}
                  disabled={!hasCoupon && !coupon.trim()}
                  onPress={() =>
                    act('coupon', async () => {
                      if (!cartId) return;
                      if (hasCoupon) await api.removeCoupon(cartId);
                      else await api.applyCoupon(cartId, coupon.trim());
                      setCoupon('');
                      await reload();
                    })
                  }
                  style={{ height: 44, paddingHorizontal: 18 }}
                />
              </Card>
              <Card style={{ gap: 8 }}>
                {before && before !== total ? (
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <T color={c.muted}>قبل الخصم</T>
                    <T color={c.muted}>{price(before)}</T>
                  </View>
                ) : null}
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <T w="bold" size={17}>
                    الإجمالي
                  </T>
                  <T w="black" size={19} color={c.gold}>
                    {price(total)}
                  </T>
                </View>
                <T size={12} color={c.muted}>
                  الخدمات والأكواد الرقمية غير قابلة للاسترجاع بعد استلامها.
                </T>
              </Card>
              <Button testID="checkout-btn" title="إتمام الطلب" icon="lock-closed" onPress={checkout} loading={busy === 'checkout'} disabled={!!busy && busy !== 'checkout'} />
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}
