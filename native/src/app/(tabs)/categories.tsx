import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, RefreshControl, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { T, Loading, ErrorView } from '../../components/ui';
import { useTheme } from '../../lib/theme';
import * as api from '../../lib/api';
import { PLATFORMS, platformByCategory } from '../../lib/platforms';
import { categoryTree } from '../../lib/catalog';
import { PlatformIcon } from '../../components/PlatformIcon';

const ORDER = PLATFORMS.map((p) => p.categoryId).filter((x): x is number => x !== null);
const rank = (c: api.Category) => {
  const i = ORDER.indexOf(Number(c.id_));
  return i === -1 ? 999 : i;
};

export default function Categories() {
  const { c } = useTheme();
  const [cats, setCats] = useState<api.Category[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setErr(null);
    try {
      const all = await categoryTree();
      setCats([...all].sort((a, b) => rank(a) - rank(b)));
    } catch (e: any) {
      setErr(e.message);
    }
  }, []);
  useEffect(() => {
    // first load runs after the screen mounts
    Promise.resolve().then(load);
  }, [load]);

  const go = (cat: api.Category) => router.push({ pathname: '/category/[id]', params: { id: String(cat.id_), name: cat.name } });

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: c.bg }}>
      <View style={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <T w="black" size={24}>
          الخدمات
        </T>
        <Pressable onPress={() => router.push('/search')} hitSlop={12} accessibilityLabel="بحث">
          <Ionicons name="search" size={24} color={c.text} />
        </Pressable>
      </View>
      {err ? (
        <ErrorView message={err} onRetry={load} />
      ) : !cats ? (
        <Loading />
      ) : (
        <FlatList
          data={cats}
          keyExtractor={(x) => x.id}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 30, gap: 10 }}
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
          renderItem={({ item }) => {
            const subs = item.sub_categories ?? [];
            const isOpen = open === item.id;
            return (
              <View style={{ backgroundColor: c.card, borderRadius: 16, borderWidth: 1, borderColor: c.border, overflow: 'hidden' }}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={item.name}
                  onPress={() => (subs.length ? setOpen(isOpen ? null : item.id) : go(item))}
                  style={{ flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12 }}
                >
                  {platformByCategory(item.id_) ? (
                    <PlatformIcon p={platformByCategory(item.id_)!} size={40} radius={12} iconSize={18} border={c.border} />
                  ) : (
                    <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: c.card2, alignItems: 'center', justifyContent: 'center' }}>
                      <Ionicons name="pricetags" size={18} color={c.gold} />
                    </View>
                  )}
                  <T w="bold" size={15} style={{ flex: 1 }}>
                    {item.name}
                  </T>
                  <Ionicons name={subs.length ? (isOpen ? 'chevron-up' : 'chevron-down') : 'chevron-back'} size={18} color={c.muted} />
                </Pressable>
                {isOpen ? (
                  <View style={{ borderTopWidth: 1, borderTopColor: c.border }}>
                    <Pressable onPress={() => go(item)} style={{ padding: 14, paddingStart: 66 }}>
                      <T w="semibold" color={c.gold}>
                        كل خدمات {item.name}
                      </T>
                    </Pressable>
                    {subs.map((s) => (
                      <Pressable key={s.id} onPress={() => go(s)} style={{ padding: 14, paddingStart: 66, borderTopWidth: 1, borderTopColor: c.border }}>
                        <T>{s.name}</T>
                      </Pressable>
                    ))}
                  </View>
                ) : null}
              </View>
            );
          }}
        />
      )}
    </SafeAreaView>
  );
}
