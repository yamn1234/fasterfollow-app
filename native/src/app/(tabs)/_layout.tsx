import React from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { font, useTheme } from '../../lib/theme';
import { useCart } from '../../lib/store';

export default function TabsLayout() {
  const { c } = useTheme();
  const { count } = useCart();
  const icon = (name: keyof typeof Ionicons.glyphMap) =>
    function TabIcon({ color, focused }: { color: any; focused: boolean }) {
      return <Ionicons name={(focused ? name : (`${name}-outline` as any)) as any} size={24} color={color ?? undefined} />;
    };
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.gold,
        tabBarInactiveTintColor: c.muted,
        tabBarStyle: { backgroundColor: c.tabBar, borderTopColor: c.border },
        tabBarLabelStyle: { fontFamily: font.semibold, fontSize: 11 },
        sceneStyle: { backgroundColor: c.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ tabBarButtonTestID: 'tab-home', title: 'الرئيسية', tabBarIcon: icon('home') }} />
      <Tabs.Screen name="categories" options={{ tabBarButtonTestID: 'tab-services', title: 'الخدمات', tabBarIcon: icon('grid') }} />
      <Tabs.Screen
        name="cart"
        options={{
          tabBarButtonTestID: 'tab-cart',
          title: 'السلة',
          tabBarIcon: icon('bag-handle'),
          tabBarBadge: count > 0 ? count : undefined,
          tabBarBadgeStyle: { backgroundColor: c.gold, color: c.goldText, fontFamily: font.bold, fontSize: 11 },
        }}
      />
      <Tabs.Screen name="account" options={{ tabBarButtonTestID: 'tab-account', title: 'حسابي', tabBarIcon: icon('person') }} />
    </Tabs>
  );
}
