import React, { useEffect, useRef, useState } from 'react';
import { FlatList, TextInput, useWindowDimensions, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ProductTile, Loading, Empty } from '../components/ui';
import { font, useTheme } from '../lib/theme';
import * as api from '../lib/api';

export default function Search() {
  const { c } = useTheme();
  const { width } = useWindowDimensions();
  const [q, setQ] = useState('');
  const [items, setItems] = useState<api.ProductCard[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const seq = useRef(0);
  const tw = (width - 16 * 2 - 12) / 2;
  const shown = q.trim().length < 2 ? null : items;

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) return;
    const my = ++seq.current;
    const t = setTimeout(async () => {
      setLoading(true);
      setErr(null);
      try {
        const r = await api.getProducts({ search: term, perPage: 30 });
        if (my === seq.current) setItems(r.items);
      } catch (e: any) {
        if (my === seq.current) setErr(e.message);
      } finally {
        if (my === seq.current) setLoading(false);
      }
    }, 350);
    return () => clearTimeout(t);
  }, [q]);

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <View style={{ margin: 16, height: 50, borderRadius: 14, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, gap: 10 }}>
        <Ionicons name="search" size={20} color={c.muted} />
        <TextInput
          testID="search-input"
          autoFocus
          value={q}
          onChangeText={setQ}
          placeholder="ابحث عن خدمة…"
          placeholderTextColor={c.muted}
          returnKeyType="search"
          textAlign="right"
          style={{ flex: 1, color: c.text, fontFamily: font.semibold, fontSize: 16 }}
        />
      </View>
      {loading && !shown ? (
        <Loading />
      ) : (
        <FlatList
          data={shown ?? []}
          numColumns={2}
          keyExtractor={(p) => String(p.id)}
          columnWrapperStyle={{ gap: 12 }}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 30, gap: 12 }}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => <ProductTile p={item} width={tw} />}
          ListEmptyComponent={
            err ? (
              <Empty icon="cloud-offline-outline" title={err} />
            ) : shown ? (
              <Empty icon="search-outline" title="ما لقينا نتائج" sub="جرّب كلمة ثانية مثل: متابعين، مشاهدات، سناب" />
            ) : (
              <Empty icon="search-outline" title="وش تدور عليه؟" sub="اكتب اسم الخدمة أو المنصة" />
            )
          }
        />
      )}
    </View>
  );
}
