import React, { useCallback, useEffect, useState } from 'react';
import { Linking, ScrollView, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Image } from 'expo-image';
import { T, Loading, ErrorView, Card, Button } from '../../components/ui';
import { useTheme } from '../../lib/theme';
import { price } from '../../lib/format';
import { SUPPORT_WHATSAPP } from '../../lib/config';
import * as api from '../../lib/api';
import { orderDate, orderNo, orderStatus, orderTotal } from '../../lib/orders';

export default function OrderDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { c } = useTheme();
  const [o, setO] = useState<any>(null);
  const [err, setErr] = useState<string | null>(null);
  const load = useCallback(async () => {
    setErr(null);
    try {
      setO(await api.getOrder(id));
    } catch (e: any) {
      setErr(e.message);
    }
  }, [id]);
  useEffect(() => {
    // first load runs after the screen mounts
    Promise.resolve().then(load);
  }, [load]);
  if (err) return <ErrorView message={err} onRetry={load} />;
  if (!o) return <Loading />;
  const items: any[] = o.items ?? o.products ?? [];
  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={{ padding: 16, gap: 12 }}>
      <Card style={{ gap: 6 }}>
        <T w="black" size={18}>
          طلب #{orderNo(o)}
        </T>
        <T color={c.gold} w="bold">
          {orderStatus(o)}
        </T>
        <T size={13} color={c.muted}>
          {orderDate(o)}
        </T>
      </Card>
      {items.map((it, i) => (
        <Card key={String(it.id ?? i)} style={{ flexDirection: 'row', gap: 12, padding: 12 }}>
          {it.image || it.thumbnail ? <Image source={{ uri: it.image?.url ?? it.image ?? it.thumbnail }} style={{ width: 60, height: 60, borderRadius: 10, backgroundColor: c.card2 }} /> : null}
          <View style={{ flex: 1, gap: 4 }}>
            <T w="semibold">{it.name ?? it.product?.name}</T>
            {(it.options ?? []).map((op: any, j: number) => (
              <T key={j} size={12} color={c.muted}>
                {op.name}: {typeof op.value === 'object' ? op.value?.name ?? '' : String(op.value ?? '')}
              </T>
            ))}
            <T size={13} color={c.muted}>
              الكمية: {it.quantity ?? 1}
            </T>
          </View>
          <T w="bold">{price(api.amount(it.total ?? it.amounts?.total ?? it.price))}</T>
        </Card>
      ))}
      <Card style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <T w="bold" size={16}>
          الإجمالي
        </T>
        <T w="black" size={17} color={c.gold}>
          {price(orderTotal(o))}
        </T>
      </Card>
      <Button
        title="تواصل مع الدعم بخصوص الطلب"
        variant="ghost"
        icon="logo-whatsapp"
        onPress={() => Linking.openURL(`https://wa.me/${SUPPORT_WHATSAPP}?text=${encodeURIComponent(`استفسار عن الطلب رقم ${orderNo(o)}`)}`)}
      />
    </ScrollView>
  );
}
