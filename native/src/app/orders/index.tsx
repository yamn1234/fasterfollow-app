import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { T, Loading, ErrorView, Empty, Card, Button } from '../../components/ui';
import { useTheme } from '../../lib/theme';
import { price } from '../../lib/format';
import * as api from '../../lib/api';
import { orderDate, orderNo, orderStatus, orderTotal } from '../../lib/orders';

export default function Orders() {
  const { c } = useTheme();
  const [items, setItems] = useState<any[] | null>(null);
  const [next, setNext] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [more, setMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setErr(null);
    try {
      const r = await api.getOrders();
      setItems(r.items);
      setNext(r.next);
    } catch (e: any) {
      setErr(e.message);
    }
  }, []);
  useEffect(() => {
    // first load runs after the screen mounts
    Promise.resolve().then(load);
  }, [load]);

  if (err) return <ErrorView message={err} onRetry={load} />;
  if (!items) return <Loading />;
  return (
    <FlatList
      style={{ backgroundColor: c.bg }}
      data={items}
      keyExtractor={(o) => String(o.id)}
      contentContainerStyle={{ padding: 16, gap: 10 }}
      refreshControl={
        <RefreshControl
          tintColor={c.gold}
          refreshing={refreshing}
          onRefresh={async () => {
            setRefreshing(true);
            await load();
            setRefreshing(false);
          }}
        />
      }
      onEndReached={async () => {
        if (!next || more) return;
        setMore(true);
        try {
          const r = await api.getOrders(next);
          setItems((p) => [...(p ?? []), ...r.items]);
          setNext(r.next);
        } catch {
          setNext(null);
        } finally {
          setMore(false);
        }
      }}
      ListFooterComponent={more ? <ActivityIndicator color={c.gold} /> : undefined}
      ListEmptyComponent={<Empty icon="receipt-outline" title="ما عندك طلبات للحين" action={<Button title="تصفح الخدمات" onPress={() => router.navigate('/categories')} style={{ paddingHorizontal: 28, marginTop: 8 }} />} />}
      renderItem={({ item }) => (
        <Pressable onPress={() => router.push({ pathname: '/orders/[id]', params: { id: String(item.id) } })}>
          <Card style={{ gap: 8 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <T w="bold">طلب #{orderNo(item)}</T>
              <View style={{ backgroundColor: c.gold + '22', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 }}>
                <T w="bold" size={12} color={c.gold}>
                  {orderStatus(item)}
                </T>
              </View>
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <T size={13} color={c.muted}>
                {orderDate(item)}
              </T>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <T w="bold">{price(orderTotal(item))}</T>
                <Ionicons name="chevron-back" size={16} color={c.muted} />
              </View>
            </View>
          </Card>
        </Pressable>
      )}
    />
  );
}
