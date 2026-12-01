import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, useWindowDimensions, View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { T, Button, Loading, ErrorView, Card } from '../../components/ui';
import { useTheme, font } from '../../lib/theme';
import { useCart } from '../../lib/store';
import { htmlToBlocks, price } from '../../lib/format';
import * as api from '../../lib/api';

const CHOICE = ['single-option', 'radio', 'select', 'dropdown', 'color', 'image', 'thumbnail', 'multiple-options', 'checkbox'];
const MULTI = ['multiple-options', 'checkbox'];

export default function ProductScreen() {
  const { id, name } = useLocalSearchParams<{ id: string; name?: string }>();
  const { c } = useTheme();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const cart = useCart();
  const [p, setP] = useState<api.ProductDetails | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [sel, setSel] = useState<Record<string, string[]>>({});
  const [txt, setTxt] = useState<Record<string, string>>({});
  const [qty, setQty] = useState(1);
  const [busy, setBusy] = useState<'add' | 'buy' | null>(null);
  const [showDesc, setShowDesc] = useState(false);
  const [missing, setMissing] = useState<string | null>(null);

  const load = useCallback(async () => {
    setErr(null);
    try {
      const d = await api.getProduct(id);
      setP(d);
      const pre: Record<string, string[]> = {};
      (d.options ?? []).forEach((o) => {
        const def = (o.details ?? []).find((v) => Number(v.is_default) === 1 && !v.is_out);
        if (def && CHOICE.includes(o.type) && !MULTI.includes(o.type)) pre[String(o.id)] = [String(def.id)];
      });
      setSel(pre);
    } catch (e: any) {
      setErr(e.message);
    }
  }, [id]);
  useEffect(() => {
    // first load runs after the screen mounts
    Promise.resolve().then(load);
  }, [load]);

  const base = useMemo(() => {
    if (!p) return 0;
    return p.is_on_sale && p.sale_price ? Number(p.sale_price) : Number(p.price || 0);
  }, [p]);

  const extra = useMemo(() => {
    if (!p) return 0;
    let s = 0;
    (p.options ?? []).forEach((o) => {
      (sel[String(o.id)] ?? []).forEach((vid) => {
        const v = (o.details ?? []).find((x) => String(x.id) === vid);
        if (v) s += Number(v.additional_price || 0);
      });
    });
    return s;
  }, [p, sel]);

  const unit = base + extra;
  const blocks = useMemo(() => htmlToBlocks(p?.description), [p]);
  const images = p?.images?.length ? p.images : p?.image?.url ? [{ url: p.image.url }] : [];
  const maxQty = p?.max_quantity && p.max_quantity > 0 ? p.max_quantity : 99;

  const validate = (): Record<string, string> | null => {
    if (!p) return null;
    const out: Record<string, string> = {};
    for (const o of p.options ?? []) {
      const k = String(o.id);
      if (CHOICE.includes(o.type)) {
        const v = sel[k] ?? [];
        if (o.required && !v.length) {
          setMissing(k);
          Alert.alert('اختر الباقة', `اختر: ${o.name}`);
          return null;
        }
        if (v.length) out[k] = v.join(',');
      } else {
        const v = (txt[k] ?? '').trim();
        if (o.required && !v) {
          setMissing(k);
          Alert.alert('بيانات ناقصة', `اكتب: ${o.name}`);
          return null;
        }
        if (v) out[k] = v;
      }
    }
    setMissing(null);
    return out;
  };

  const add = async (mode: 'add' | 'buy') => {
    const opts = validate();
    if (!opts || !p) return;
    setBusy(mode);
    try {
      await cart.add(p.id, qty, opts);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      if (mode === 'buy') router.navigate('/cart');
      else
        Alert.alert('تمت الإضافة للسلة', p.name, [
          { text: 'متابعة التسوق', style: 'cancel' },
          { text: 'عرض السلة', onPress: () => router.navigate('/cart') },
        ]);
    } catch (e: any) {
      Alert.alert('ما تمت الإضافة', e.message);
    } finally {
      setBusy(null);
    }
  };

  if (err) return <ErrorView message={err} onRetry={load} />;
  if (!p) return <Loading />;

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <Stack.Screen options={{ title: name ? String(name).slice(0, 28) : '' }} />
      <ScrollView contentContainerStyle={{ paddingBottom: 140 }} keyboardShouldPersistTaps="handled">
        {images.length ? (
          <FlatList
            horizontal
            pagingEnabled
            data={images}
            keyExtractor={(x, i) => x.url + i}
            showsHorizontalScrollIndicator={false}
            renderItem={({ item }) => <Image source={{ uri: item.url }} style={{ width, height: width * 0.8, backgroundColor: c.card2 }} contentFit="cover" transition={150} />}
          />
        ) : null}

        <View style={{ padding: 16, gap: 10 }}>
          <T w="black" size={21} style={{ lineHeight: 32 }}>
            {p.name}
          </T>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <T w="black" size={22} color={c.gold}>
              {price(unit)}
            </T>
            {p.is_on_sale && p.regular_price ? (
              <T color={c.muted} style={{ textDecorationLine: 'line-through' }}>
                {price(Number(p.regular_price) + extra)}
              </T>
            ) : null}
            {p.rating?.stars ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginStart: 'auto' }}>
                <Ionicons name="star" size={14} color={c.gold} />
                <T size={13} color={c.muted}>
                  {Number(p.rating.stars).toFixed(1)} ({p.rating.count ?? 0})
                </T>
              </View>
            ) : null}
          </View>

          {(p.options ?? []).map((o) => {
            const k = String(o.id);
            const isChoice = CHOICE.includes(o.type);
            const multi = MULTI.includes(o.type);
            return (
              <Card key={k} style={[{ gap: 10, padding: 14 }, missing === k && { borderColor: c.danger, borderWidth: 1.5 }]}>
                <T w="bold" size={15}>
                  {o.name}
                  {o.required ? <T color={c.danger}> *</T> : null}
                </T>
                {isChoice ? (
                  (o.details ?? []).map((v) => {
                    const vid = String(v.id);
                    const on = (sel[k] ?? []).includes(vid);
                    const total = base + Number(v.additional_price || 0);
                    return (
                      <Pressable
                        key={vid}
                        testID={`opt-${k}-${vid}`}
                        disabled={v.is_out}
                        accessibilityRole={multi ? 'checkbox' : 'radio'}
                        accessibilityState={{ checked: on, disabled: v.is_out }}
                        onPress={() => {
                          Haptics.selectionAsync().catch(() => {});
                          setSel((s) => {
                            const cur = s[k] ?? [];
                            return { ...s, [k]: multi ? (on ? cur.filter((x) => x !== vid) : [...cur, vid]) : [vid] };
                          });
                        }}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 10,
                          padding: 12,
                          borderRadius: 12,
                          borderWidth: 1.5,
                          borderColor: on ? c.gold : c.border,
                          backgroundColor: on ? c.gold + '14' : c.card2,
                          opacity: v.is_out ? 0.45 : 1,
                        }}
                      >
                        <Ionicons name={multi ? (on ? 'checkbox' : 'square-outline') : on ? 'radio-button-on' : 'radio-button-off'} size={20} color={on ? c.gold : c.muted} />
                        <T w={on ? 'bold' : 'semibold'} style={{ flex: 1 }}>
                          {v.name}
                        </T>
                        <T w="bold" color={on ? c.gold : c.text}>
                          {v.is_out ? 'نفد' : multi ? `+${price(Number(v.additional_price || 0))}` : price(total)}
                        </T>
                      </Pressable>
                    );
                  })
                ) : (
                  <TextInput
                    testID={`input-${k}`}
                    value={txt[k] ?? ''}
                    onChangeText={(t) => setTxt((s) => ({ ...s, [k]: t }))}
                    placeholder={o.placeholder || (/(رابط|link|url)/i.test(o.name) ? 'https://' : 'اكتب هنا')}
                    placeholderTextColor={c.muted}
                    multiline={o.type === 'textarea'}
                    keyboardType={o.type === 'number' ? 'number-pad' : /(رابط|link|url)/i.test(o.name) ? 'url' : o.type === 'email' ? 'email-address' : 'default'}
                    autoCapitalize="none"
                    autoCorrect={false}
                    textAlign="right"
                    style={{
                      minHeight: o.type === 'textarea' ? 70 : 48,
                      borderRadius: 12,
                      borderWidth: 1,
                      borderColor: c.border,
                      backgroundColor: c.card2,
                      color: c.text,
                      paddingHorizontal: 14,
                      paddingVertical: 10,
                      fontFamily: font.regular,
                      fontSize: 15,
                      textAlignVertical: o.type === 'textarea' ? 'top' : 'center',
                    }}
                  />
                )}
              </Card>
            );
          })}

          {p.type !== 'service' || maxQty > 1 ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 }}>
              <T w="bold">الكمية</T>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                <Pressable onPress={() => setQty((q) => Math.min(maxQty, q + 1))} hitSlop={8} style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: c.card, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: c.border }}>
                  <Ionicons name="add" size={20} color={c.text} />
                </Pressable>
                <T w="bold" size={17}>
                  {qty}
                </T>
                <Pressable onPress={() => setQty((q) => Math.max(1, q - 1))} hitSlop={8} style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: c.card, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: c.border }}>
                  <Ionicons name="remove" size={20} color={c.text} />
                </Pressable>
              </View>
            </View>
          ) : null}

          {blocks.length ? (
            <Card style={{ gap: 8, marginTop: 6 }}>
              <Pressable onPress={() => setShowDesc((s) => !s)} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <T w="bold" size={16}>
                  تفاصيل الخدمة
                </T>
                <Ionicons name={showDesc ? 'chevron-up' : 'chevron-down'} size={18} color={c.muted} />
              </Pressable>
              {(showDesc ? blocks : blocks.slice(0, 3)).map((b, i) =>
                b.kind === 'h' ? (
                  <T key={i} w="bold" size={15} style={{ marginTop: 6 }}>
                    {b.text}
                  </T>
                ) : b.kind === 'li' ? (
                  <View key={i} style={{ flexDirection: 'row', gap: 8 }}>
                    <T color={c.gold}>•</T>
                    <T color={c.muted} style={{ flex: 1, lineHeight: 24 }}>
                      {b.text}
                    </T>
                  </View>
                ) : (
                  <T key={i} color={c.muted} style={{ lineHeight: 24 }}>
                    {b.text}
                  </T>
                )
              )}
              {!showDesc && blocks.length > 3 ? (
                <Pressable onPress={() => setShowDesc(true)}>
                  <T w="semibold" color={c.gold}>
                    عرض المزيد
                  </T>
                </Pressable>
              ) : null}
            </Card>
          ) : null}
        </View>
      </ScrollView>

      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: 12, paddingBottom: Math.max(insets.bottom, 12), backgroundColor: c.tabBar, borderTopWidth: 1, borderTopColor: c.border, flexDirection: 'row', gap: 10, alignItems: 'center' }}>
        <View style={{ minWidth: 78 }}>
          <T size={12} color={c.muted}>
            الإجمالي
          </T>
          <T w="black" size={18}>
            {price(unit * qty)}
          </T>
        </View>
        <Pressable
          testID="add-to-cart"
          accessibilityRole="button"
          accessibilityLabel="أضف للسلة"
          onPress={() => add('add')}
          disabled={!!busy || p.is_out_of_stock}
          style={({ pressed }) => ({ flex: 1, height: 52, borderRadius: 14, borderWidth: 1.5, borderColor: c.gold, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: c.card, opacity: busy || p.is_out_of_stock ? 0.5 : pressed ? 0.85 : 1 })}
        >
          {busy === 'add' ? <ActivityIndicator color={c.gold} /> : <Ionicons name="bag-add" size={20} color={c.gold} />}
          <T w="bold" color={c.gold}>
            أضف للسلة
          </T>
        </Pressable>
        <Button testID="buy-now" title="اطلب الآن" onPress={() => add('buy')} loading={busy === 'buy'} disabled={!!busy || p.is_out_of_stock} style={{ flex: 1 }} />
      </View>
    </KeyboardAvoidingView>
  );
}
