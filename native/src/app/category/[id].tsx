import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, useWindowDimensions, View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { ProductTile, Loading, ErrorView, Empty, T } from '../../components/ui';
import { PlatformIcon } from '../../components/PlatformIcon';
import { useTheme } from '../../lib/theme';
import { platformByCategory } from '../../lib/platforms';
import { categoryTree, findCategory, subIcon } from '../../lib/catalog';
import * as api from '../../lib/api';

export default function CategoryScreen() {
  const { id, name } = useLocalSearchParams<{ id: string; name?: string }>();
  const { c } = useTheme();
  const { width } = useWindowDimensions();
  const [items, setItems] = useState<api.ProductCard[] | null>(null);
  const [subs, setSubs] = useState<api.Category[]>([]);
  const [title, setTitle] = useState<string>(name || '');
  const [next, setNext] = useState<string | null>(null);
  const [more, setMore] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const gap = 12;
  const tw = (width - 16 * 2 - gap) / 2;
  const platform = platformByCategory(id);

  const load = useCallback(async () => {
    setErr(null);
    try {
      const [r, tree] = await Promise.all([api.getProducts({ categoryId: id, perPage: 20 }), categoryTree().catch(() => [] as api.Category[])]);
      const cat = findCategory(tree, id);
      if (cat?.name && !name) setTitle(cat.name);
      setSubs(cat?.sub_categories ?? []);
      setItems(r.items);
      setNext(r.next);
    } catch (e: any) {
      setErr(e.message);
    }
  }, [id, name]);
  useEffect(() => {
    // first load runs after the screen mounts
    Promise.resolve().then(load);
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

  const header = (
    <View style={{ gap: 14, marginBottom: 4 }}>
      <LinearGradient
        colors={platform ? (platform.colors.length > 2 ? [platform.colors[1], platform.colors[2], platform.colors[3] ?? platform.colors[2]] : [c.card2, c.card]) : [c.card2, c.card]}
        start={{ x: 1, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={{ borderRadius: 22, padding: 20, minHeight: 130, justifyContent: 'flex-end', borderWidth: 1, borderColor: c.border, overflow: 'hidden' }}
      >
        <View style={{ position: 'absolute', top: 16, end: 16 }}>
          {platform ? (
            <PlatformIcon p={platform} size={52} radius={16} iconSize={24} border="rgba(255,255,255,0.25)" />
          ) : (
            <View style={{ width: 52, height: 52, borderRadius: 16, backgroundColor: c.gold + '22', alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="pricetags" size={24} color={c.gold} />
            </View>
          )}
        </View>
        <T w="black" size={24} color="#fff">
          {platform ? `خدمات ${platform.name}` : title}
        </T>
        {platform?.subtitle ? (
          <T size={13} color="rgba(255,255,255,0.85)" style={{ marginTop: 4 }}>
            {platform.subtitle}
          </T>
        ) : null}
      </LinearGradient>

      {subs.length ? (
        <View style={{ gap: 0 }}>
          <T w="bold" size={17} style={{ marginBottom: 10 }}>
            اختر الخدمة
          </T>
          <View style={{ backgroundColor: c.card, borderRadius: 18, borderWidth: 1, borderColor: c.border, overflow: 'hidden' }}>
            {subs.map((s, i) => (
              <Pressable
                key={s.id}
                accessibilityRole="button"
                accessibilityLabel={s.name}
                onPress={() => router.push({ pathname: '/category/[id]', params: { id: String(s.id_), name: s.name } })}
                style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderTopWidth: i ? 1 : 0, borderTopColor: c.border, backgroundColor: pressed ? c.card2 : 'transparent' })}
              >
                <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: c.gold + '1A', alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name={subIcon(s.name) as any} size={19} color={c.gold} />
                </View>
                <T w="bold" size={15} style={{ flex: 1 }}>
                  {s.name}
                </T>
                <Ionicons name="chevron-back" size={18} color={c.muted} />
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}
      {items?.length ? (
        <T w="bold" size={17} style={{ marginTop: subs.length ? 10 : 0 }}>
          {subs.length ? 'كل الخدمات' : 'الخدمات'}
        </T>
      ) : null}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack.Screen options={{ title: platform ? platform.name : title }} />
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
          ListHeaderComponent={header}
          renderItem={({ item }) => <ProductTile p={item} width={tw} />}
          onEndReached={loadMore}
          onEndReachedThreshold={0.5}
          ListEmptyComponent={subs.length ? undefined : <Empty icon="pricetags-outline" title="ما فيه خدمات هنا حالياً" />}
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
