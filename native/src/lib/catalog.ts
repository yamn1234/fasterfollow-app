import * as api from './api';

let treeP: Promise<api.Category[]> | null = null;
/** Category tree, fetched once per app session (retries on failure). */
export function categoryTree(): Promise<api.Category[]> {
  if (!treeP) treeP = api.getCategories().catch((e) => { treeP = null; throw e; });
  return treeP;
}
export function findCategory(tree: api.Category[], id: string | number): api.Category | null {
  for (const c of tree) {
    if (String(c.id_) === String(id)) return c;
    const s = findCategory(c.sub_categories ?? [], id);
    if (s) return s;
  }
  return null;
}
export function subIcon(name: string): string {
  if (/متابع|فلورز|مشترك/.test(name)) return 'people';
  if (/لايك|اعجاب|إعجاب/.test(name)) return 'heart';
  if (/ستوري|قصص/.test(name)) return 'eye';
  if (/مشاهد|ريلز|فيديو/.test(name)) return 'play-circle';
  if (/تعليق/.test(name)) return 'chatbubble-ellipses';
  if (/اكسبلور|تفاعل|بكج|باقة/.test(name)) return 'trending-up';
  if (/يوزر|حساب/.test(name)) return 'at';
  if (/لايف|بث/.test(name)) return 'radio';
  if (/سكور|نقاط/.test(name)) return 'flash';
  if (/شير|مشارك|ريتويت/.test(name)) return 'share-social';
  if (/توثيق/.test(name)) return 'checkmark-circle';
  return 'pricetag';
}
