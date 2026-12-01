import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useTheme } from '../../lib/theme';
import { htmlToBlocks } from '../../lib/format';
import * as api from '../../lib/api';
import { ErrorView, Loading, T } from '../../components/ui';

/** Store pages (privacy, terms, refund) rendered natively from the store's own content. */
export default function StorePage() {
  const { id, title } = useLocalSearchParams<{ id: string; title?: string }>();
  const { c } = useTheme();
  const [page, setPage] = useState<api.StorePage | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setPage(await api.getPage(String(id)));
    } catch (e: any) {
      setError(e?.message || 'صار خطأ');
    }
  }, [id]);

  useEffect(() => {
    Promise.resolve().then(load);
  }, [load]);

  const blocks = useMemo(() => htmlToBlocks(page?.content), [page]);

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Stack.Screen options={{ title: page?.name || title || '' }} />
      {error ? (
        <ErrorView message={error} onRetry={load} />
      ) : !page ? (
        <Loading />
      ) : (
        <ScrollView contentContainerStyle={{ padding: 20, gap: 10, paddingBottom: 40 }}>
          <T w="bold" size={22} style={{ marginBottom: 6 }}>
            {page.name}
          </T>
          {blocks.map((b, i) =>
            b.kind === 'h' ? (
              <T key={i} w="bold" size={16} style={{ marginTop: 10 }}>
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
        </ScrollView>
      )}
    </View>
  );
}
