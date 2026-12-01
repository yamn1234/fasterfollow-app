/** Main store sections, same order and look as the store website. */
export type Platform = {
  key: string;
  name: string;
  categoryId: number | null; // null = open the services tab
  icon: string;
  iconSet: 'fa6-brand' | 'fa6' | 'ion';
  colors: [string, string, ...string[]];
  fg: string;
  subtitle: string;
};
export const PLATFORMS: Platform[] = [
  { key: 'instagram', name: 'انستقرام', categoryId: 1248447987, icon: 'instagram', iconSet: 'fa6-brand', colors: ['#FEDA75', '#FA7E1E', '#D62976', '#962FBF'], fg: '#fff', subtitle: 'متابعين ولايكات ومشاهدات وتعليقات من حسابات عربية وخليجية' },
  { key: 'tiktok', name: 'تيك توك', categoryId: 1832009303, icon: 'tiktok', iconSet: 'fa6-brand', colors: ['#111111', '#000000'], fg: '#fff', subtitle: 'لايكات ومشاهدات وبث مباشر وتعليقات وحسابات' },
  { key: 'snapchat', name: 'سناب شات', categoryId: 754093200, icon: 'snapchat', iconSet: 'fa6-brand', colors: ['#FFFC00', '#FFE600'], fg: '#000', subtitle: 'سكور ويوزرات وحسابات مميزة ومتابعين' },
  { key: 'youtube', name: 'يوتيوب', categoryId: 1990276475, icon: 'youtube', iconSet: 'fa6-brand', colors: ['#FF2D2D', '#D90000'], fg: '#fff', subtitle: 'مشتركين ولايكات ومشاهدات وتعليقات لقناتك' },
  { key: 'x', name: 'اكس', categoryId: 405094608, icon: 'x-twitter', iconSet: 'fa6-brand', colors: ['#111111', '#000000'], fg: '#fff', subtitle: 'متابعين ولايكات وريتويت ومشاهدات' },
  { key: 'jaco', name: 'جاكو', categoryId: 1678186289, icon: 'chatbubble-ellipses', iconSet: 'ion', colors: ['#FB5C8F', '#A855F7'], fg: '#fff', subtitle: 'متابعين ولايكات وتعليقات للبث المباشر' },
  { key: 'facebook', name: 'فيسبوك', categoryId: 2145707969, icon: 'facebook', iconSet: 'fa6-brand', colors: ['#1877F2', '#0B5FD7'], fg: '#fff', subtitle: 'متابعين ولايكات للصفحات والحسابات' },
  { key: 'more', name: 'المزيد', categoryId: null, icon: 'grid', iconSet: 'ion', colors: ['#1B2440', '#1B2440'], fg: '#FFAB01', subtitle: '' },
];
export const platformByCategory = (id: number | string) => PLATFORMS.find((p) => p.categoryId !== null && String(p.categoryId) === String(id));
