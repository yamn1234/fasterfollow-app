import React from 'react';
import { View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { FontAwesome6, Ionicons } from '@expo/vector-icons';
import type { Platform } from '../lib/platforms';

export function PlatformIcon({ p, size = 60, radius = 18, iconSize = 26, border }: { p: Platform; size?: number; radius?: number; iconSize?: number; border?: string }) {
  const icon =
    p.iconSet === 'ion' ? (
      <Ionicons name={p.icon as any} size={iconSize} color={p.fg} />
    ) : (
      <FontAwesome6 name={p.icon as any} size={iconSize} color={p.fg} {...(p.iconSet === 'fa6-brand' ? ({ brand: true } as any) : {})} />
    );
  return (
    <LinearGradient colors={p.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: size, height: size, borderRadius: radius, alignItems: 'center', justifyContent: 'center', borderWidth: border ? 1 : 0, borderColor: border }}>
      <View>{icon}</View>
    </LinearGradient>
  );
}
