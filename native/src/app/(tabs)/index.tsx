import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Image } from 'expo-image';
import * as Clipboard from 'expo-clipboard';
import { Ionicons, FontAwesome6 } from '@expo/vector-icons';
import { T, ProductTile, SectionTitle, ErrorView, Loading } from '../../components/ui';
import { useTheme } from '../../lib/theme';
import { PLATFORMS } from '../../lib/platforms';
import * as api from '../../lib/api';

const BRANDS = ['instagram', 'tiktok', 'snapchat', 'youtube', 'x-twitter', 'google', 'facebook', 'telegram', 'whatsapp'];

export default function Home() {
  const { c } = useTheme();
  const { width } = useWindowDimensions();
  const [best, setBest] = useState<api.ProductCard[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [copied, setCopied] = useState(false);
  const pad = 16;
  const tileW = Math.min(170, (width - pad * 2 - 12) / 2.3);

  const load = useCallback(async () => {
    setErr(null);
    try {
      const [sales, latest] = await Promise.all([
        api.getProducts({ source: 'sales', perPage: 10 }).catch(() => ({ items: [] as api.ProductCard[], next: null })),
        api.getProducts({ source: 'latest', perPage: 10 }),
      ]);
      setBest(sales.items.length ? sales.items : latest.items);
    } catch (e: any) {
      setErr(e.message);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const hour = new Date().getHours();
  const greet = hour < 12 ? 'صباح الخير' : 'مساء الخير';
  const cols = 4;
  const pw = (width - pad * 2 - 12 * (cols - 1)) / cols;

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: c.bg }}>
      <ScrollView
        contentContainerStyle={{ padding: pad, paddingBottom: 32 }}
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
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View>
            <T size={13} color={c.muted}>
              {greet}
            </T>
            <T w="black" size={24}>
              وش تبي تكبّر اليوم؟
            </T>
          </View>
          <Image source={require('../../../assets/logo.png')} style={{ width: 52, height: 52 }} contentFit="contain" accessibilityLabel="فاستر فولو" />
        </View>

        <Pressable
          onPress={() => router.push('/search')}
          accessibilityRole="search"
          style={{ marginTop: 16, height: 50, borderRadius: 14, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, gap: 10 }}
        >
          <Ionicons name="search" size={20} color={c.muted} />
          <T color={c.muted}>ابحث: متابعين، لايكات، مشاهدات…</T>
        </Pressable>

        <Pressable
          onPress={async () => {
            await Clipboard.setStringAsync('FA10');
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          }}
          style={{ marginTop: 16, borderRadius: 20, padding: 18, backgroundColor: c.card2, borderWidth: 1, borderColor: c.gold + '55', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
        >
          <View style={{ flex: 1, gap: 2 }}>
            <T w="black" size={20}>
              خصم 10% على أول طلب
            </T>
            <T size={13} color={c.muted}>
              استخدم الكود عند الدفع (ما يشمل الأكواد والاشتراكات والحسابات الرقمية)
            </T>
          </View>
          <View style={{ backgroundColor: c.gold, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 8, marginStart: 10 }}>
            <T w="bold" color={c.goldText}>
              {copied ? 'تم النسخ' : 'FA10'}
            </T>
          </View>
        </Pressable>

        <SectionTitle title="المنصات" action="الكل" onAction={() => router.push('/categories')} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
          {PLATFORMS.map((p) => (
            <Pressable
              key={p.key}
              accessibilityRole="button"
              accessibilityLabel={p.name}
              onPress={() => router.push({ pathname: '/category/[id]', params: { id: String(p.categoryId), name: p.name } })}
              style={{ width: pw, alignItems: 'center', gap: 6 }}
            >
              <View style={{ width: 60, height: 60, borderRadius: 18, backgroundColor: p.bg, alignItems: 'center', justifyContent: 'center', borderWidth: p.bg === '#000000' ? 1 : 0, borderColor: c.border }}>
                <FontAwesome6 name={p.icon as any} size={26} color={p.fg} brand={BRANDS.includes(p.icon) as any} />
              </View>
              <T w="semibold" size={12} numberOfLines={1} style={{ textAlign: 'center' }}>
                {p.name}
              </T>
            </Pressable>
          ))}
        </View>

        <SectionTitle title="الأكثر طلباً" />
        {err ? (
          <ErrorView message={err} onRetry={load} />
        ) : !best ? (
          <Loading />
        ) : (
          <FlatList
            horizontal
            data={best}
            keyExtractor={(p) => String(p.id)}
            renderItem={({ item }) => <ProductTile p={item} width={tileW} />}
            ItemSeparatorComponent={() => <View style={{ width: 12 }} />}
            showsHorizontalScrollIndicator={false}
            inverted={false}
          />
        )}

        <View style={{ marginTop: 24, flexDirection: 'row', gap: 10 }}>
          {[
            { i: 'flash', t: 'تنفيذ آلي' },
            { i: 'shield-checkmark', t: 'خدمات آمنة لحسابك' },
            { i: 'chatbubbles', t: 'دعم فني سريع' },
          ].map((f) => (
            <View key={f.t} style={{ flex: 1, backgroundColor: c.card, borderRadius: 16, padding: 12, alignItems: 'center', gap: 6, borderWidth: 1, borderColor: c.border }}>
              <Ionicons name={f.i as any} size={22} color={c.gold} />
              <T w="semibold" size={12} style={{ textAlign: 'center' }}>
                {f.t}
              </T>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
