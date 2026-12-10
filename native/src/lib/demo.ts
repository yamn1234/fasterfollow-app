/**
 * وضع المراجعة (Apple App Review / Google Play): حساب تجريبي برمز تحقق ثابت.
 * كل ردوده محلية ووهمية — ما يوصل لأي بيانات عميل حقيقية ولا يرسل توكن للمتجر.
 * الدخول: REVIEW_EMAIL + REVIEW_CODE من config.ts.
 */
import { REVIEW_CODE, REVIEW_EMAIL } from './config';

export const DEMO_TOKEN = 'ff-app-review-demo-session-token-v1';

const day = (n: number) => new Date(Date.now() - n * 864e5).toISOString().replace('T', ' ').slice(0, 19);
const sar = (n: number) => ({ amount: n, currency: 'SAR' });

const ORDERS = [
  {
    id: 900001,
    reference_id: 'DEMO-1001',
    status: 'مكتمل',
    date: { date: day(2) },
    total: sar(49),
    items: [{ id: 1, name: 'زيادة متابعين انستقرام', quantity: 1, total: sar(49), options: [{ name: 'الكمية', value: '1000 متابع' }, { name: 'رابط الحساب', value: 'instagram.com/fasterfollow' }] }],
  },
  {
    id: 900002,
    reference_id: 'DEMO-1002',
    status: 'قيد التنفيذ',
    date: { date: day(0) },
    total: sar(29),
    items: [{ id: 2, name: 'مشاهدات تيك توك', quantity: 1, total: sar(29), options: [{ name: 'الكمية', value: '10000 مشاهدة' }] }],
  },
];

/** يرجّع رد وهمي للمسارات اللي تحتاج حساب، أو undefined عشان الطلب يروح للمتجر عادي (كزائر). */
export function demoResponse(path: string, method: string, form?: Record<string, any>): any {
  const p = path.replace(/^https?:\/\/[^/]+\/store\/v1\//, '').split('?')[0];
  if (p === 'auth/user') return { success: true, data: { id: 0, first_name: 'App', last_name: 'Review', email: REVIEW_EMAIL, mobile: '' } };
  if (p === 'orders') return { success: true, data: ORDERS, cursor: { next: null } };
  const m = /^orders\/(\d+)$/.exec(p);
  if (m) {
    const o = ORDERS.find((x) => String(x.id) === m[1]);
    if (o) return { success: true, data: o };
  }
  if (p === 'account/data-request' && method === 'POST') return { success: true, data: { message: 'code sent' } };
  if (p === 'account/data-request/verify' && method === 'POST') {
    if (String(form?.code ?? '').trim() !== REVIEW_CODE) {
      const e: any = new Error('رمز التأكيد غير صحيح');
      e.status = 422;
      throw e;
    }
    return { success: true, data: { message: 'deleted' } };
  }
  if (p === 'auth/logout') return { success: true };
  return undefined;
}
