import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, useWindowDimensions, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { ProductTile, Loading, ErrorView, Empty } from '../../components/ui';
import { useTheme } from '../../lib/theme';
import * as api from '../../lib/api';

export default function CategoryScreen() {
  const { id, name } = useLocalSearchParams<{ id: string; name?: string }>();
  const { c } = useTheme();
  const { width } = useWindowDimensions();
  const [items, setItems] = useState<api.ProductCard[] | null>(null);
  const [next, setNext] = useState<string | null>(null);
  const [more, setMore] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const gap = 12;
  const tw = (width - 16 * 2 - gap) / 2;

  const load = useCallback(async () => {
    setErr(null);
    try {
      const r = await api.getProducts({ categoryId: id, perPage: 20 });
      setItems(r.items);
      setNext(r.next);
    } catch (e: any) {
      setErr(e.message);
    }
  }, [id]);
  useEffect(() => {
    load();
  }, [load]);

  const loadMore = async () => {
    if (!next || more) return;
    setMore(true);
    try {
      const r = await api.getProducts({ next });
      setItems((p) => [...(p ?? []), ...r.items.filter((x) => !(p ?? []).some((y) => String(y.id) === String(x.id)))]);
      setNext(r.next);
    } catch {
      setNext(null);
    } finally {
      setMore(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack.Screen options={{ title: name || '' }} />
      {err ? (
        <ErrorView message={err} onRetry={load} />
      ) : !items ? (
        <Loading />
      ) : (
        <FlatList
          data={items}
          numColumns={2}
          keyExtractor={(p) => String(p.id)}
          columnWrapperStyle={{ gap }}
          contentContainerStyle={{ padding: 16, gap }}
          renderItem={({ item }) => <ProductTile p={item} width={tw} />}
          onEndReached={loadMore}
          onEndReachedThreshold={0.5}
          ListEmptyComponent={<Empty icon="pricetags-outline" title="ما فيه خدمات هنا حالياً" />}
          ListFooterComponent={more ? <ActivityIndicator color={c.gold} style={{ margin: 16 }} /> : undefined}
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
        />
      )}
    </View>
  );
}
