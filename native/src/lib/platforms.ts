/** Main store sections shown as platform tiles on the home screen (category ids from the store). */
export type Platform = { key: string; name: string; categoryId: number; icon: string; bg: string; fg: string };
export const PLATFORMS: Platform[] = [
  { key: 'instagram', name: 'انستقرام', categoryId: 1248447987, icon: 'instagram', bg: '#C13584', fg: '#fff' },
  { key: 'tiktok', name: 'تيك توك', categoryId: 1832009303, icon: 'tiktok', bg: '#000000', fg: '#fff' },
  { key: 'snapchat', name: 'سناب شات', categoryId: 754093200, icon: 'snapchat', bg: '#FFFC00', fg: '#000' },
  { key: 'youtube', name: 'يوتيوب', categoryId: 1990276475, icon: 'youtube', bg: '#FF0000', fg: '#fff' },
  { key: 'x', name: 'اكس', categoryId: 405094608, icon: 'x-twitter', bg: '#000000', fg: '#fff' },
  { key: 'live', name: 'بث مباشر', categoryId: 520324636, icon: 'tower-broadcast', bg: '#7C3AED', fg: '#fff' },
  { key: 'subs', name: 'اشتراكات رقمية', categoryId: 76933875, icon: 'key', bg: '#0EA5E9', fg: '#fff' },
  { key: 'google', name: 'جوجل', categoryId: 832023376, icon: 'google', bg: '#FFFFFF', fg: '#4285F4' },
];
