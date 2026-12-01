import React from 'react';
import { ActivityIndicator, Pressable, StyleProp, StyleSheet, Text, TextProps, TextStyle, View, ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { font, useTheme } from '../lib/theme';
import { price } from '../lib/format';
import type { ProductCard as P } from '../lib/api';
import { prefetchProduct } from '../lib/api';

type TP = TextProps & { w?: keyof typeof font; size?: number; color?: string; style?: StyleProp<TextStyle> };
export function T({ w = 'regular', size = 15, color, style, ...rest }: TP) {
  const { c } = useTheme();
  return <Text {...rest} style={[{ fontFamily: font[w], fontSize: size, color: color ?? c.text, textAlign: 'auto', writingDirection: 'rtl' }, style]} />;
}

export function Button({
  title,
  onPress,
  loading,
  disabled,
  variant = 'gold',
  icon,
  style,
  testID,
}: {
  testID?: string;
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: 'gold' | 'ghost' | 'danger';
  icon?: keyof typeof Ionicons.glyphMap;
  style?: StyleProp<ViewStyle>;
}) {
  const { c } = useTheme();
  const bg = variant === 'gold' ? c.gold : 'transparent';
  const fg = variant === 'gold' ? c.goldText : variant === 'danger' ? c.danger : c.text;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        { height: 52, borderRadius: 14, backgroundColor: bg, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8, opacity: disabled ? 0.5 : pressed ? 0.85 : 1 },
        variant !== 'gold' && { borderWidth: 1, borderColor: variant === 'danger' ? c.danger : c.border },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          <T w="bold" size={16} color={fg}>
            {title}
          </T>
          {icon ? <Ionicons name={icon} size={18} color={fg} /> : null}
        </>
      )}
    </Pressable>
  );
}

export function Loading() {
  const { c } = useTheme();
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 }}>
      <ActivityIndicator color={c.gold} size="large" />
    </View>
  );
}

export function ErrorView({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const { c } = useTheme();
  return (
    <View style={{ alignItems: 'center', justifyContent: 'center', padding: 32, gap: 14 }}>
      <Ionicons name="cloud-offline-outline" size={44} color={c.muted} />
      <T w="semibold" style={{ textAlign: 'center' }}>
        {message}
      </T>
      {onRetry ? <Button title="إعادة المحاولة" onPress={onRetry} style={{ paddingHorizontal: 28 }} /> : null}
    </View>
  );
}

export function Empty({ icon, title, sub, action }: { icon: keyof typeof Ionicons.glyphMap; title: string; sub?: string; action?: React.ReactNode }) {
  const { c } = useTheme();
  return (
    <View style={{ alignItems: 'center', padding: 36, gap: 10 }}>
      <View style={{ width: 84, height: 84, borderRadius: 42, backgroundColor: c.card, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={icon} size={38} color={c.gold} />
      </View>
      <T w="bold" size={18} style={{ textAlign: 'center' }}>
        {title}
      </T>
      {sub ? (
        <T color={c.muted} style={{ textAlign: 'center' }}>
          {sub}
        </T>
      ) : null}
      {action}
    </View>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  return <View style={[{ backgroundColor: c.card, borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, borderColor: c.border, padding: 16 }, style]}>{children}</View>;
}

export function productPrice(p: P) {
  const sale = p.is_on_sale && p.sale_price ? Number(p.sale_price) : null;
  const base = Number(p.starting_price || p.price || 0);
  return { now: sale ?? base, before: sale ? Number(p.regular_price || p.price) : null, from: !!p.starting_price };
}

export function ProductTile({ p, width }: { p: P; width: number }) {
  const { c } = useTheme();
  const pr = productPrice(p);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${p.name}، ${pr.from ? 'يبدأ من ' : ''}${price(pr.now)}`}
      onPressIn={() => prefetchProduct(p.id)}
      onPress={() => router.push({ pathname: '/product/[id]', params: { id: String(p.id), name: p.name } })}
      style={({ pressed }) => ({ width, backgroundColor: c.card, borderRadius: 18, overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth, borderColor: c.border, opacity: pressed ? 0.9 : 1 })}
    >
      <Image source={p.image?.url ? { uri: p.image.url } : undefined} style={{ width: '100%', aspectRatio: 1, backgroundColor: c.card2 }} contentFit="cover" cachePolicy="memory-disk" transition={150} recyclingKey={String(p.id)} />
      <View style={{ padding: 10, gap: 4 }}>
        <T w="semibold" size={13} numberOfLines={2} style={{ minHeight: 40, lineHeight: 20 }}>
          {p.name}
        </T>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
            <T w="bold" size={15} color={c.gold}>
              {pr.from ? 'يبدأ من ' : ''}
              {price(pr.now)}
            </T>
            {pr.before ? (
              <T size={12} color={c.muted} style={{ textDecorationLine: 'line-through' }}>
                {price(pr.before)}
              </T>
            ) : null}
          </View>
          {p.rating?.stars ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
              <Ionicons name="star" size={11} color={c.gold} />
              <T size={11} color={c.muted}>
                {Number(p.rating.stars).toFixed(1)}
              </T>
            </View>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

export function SectionTitle({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 22, marginBottom: 12 }}>
      <T w="bold" size={18}>
        {title}
      </T>
      {action ? (
        <Pressable onPress={onAction} hitSlop={10}>
          <T w="semibold" size={13} color={c.gold}>
            {action}
          </T>
        </Pressable>
      ) : null}
    </View>
  );
}
