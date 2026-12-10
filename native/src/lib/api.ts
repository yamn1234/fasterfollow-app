import { API, REVIEW_CODE, REVIEW_EMAIL, STORE_ID } from './config';
import { demoResponse, DEMO_TOKEN } from './demo';
import { cached, prefetch } from './cache';

/** Salla storefront API client (the same public API the store website uses). */

export class ApiError extends Error {
  status: number;
  fields?: Record<string, string[]>;
  code?: string;
  constructor(message: string, status: number, fields?: Record<string, string[]>, code?: string) {
    super(message);
    this.status = status;
    this.fields = fields;
    this.code = code;
  }
}

// Cart / item ids are 19-digit numbers: JSON.parse would round them, so keep them as strings.
export function parseJson(text: string): any {
  return JSON.parse(text.replace(/([:\[,]\s*)(-?\d{16,})(?=\s*[,\]}])/g, '$1"$2"'));
}

let token: string | null = null;
let onUnauthorized: (() => void) | null = null;
export function setToken(t: string | null) {
  token = t;
}
export function getToken() {
  return token;
}
/** حساب المراجعة التجريبي (Apple/Google): ما يرسل أي توكن للمتجر وردوده محلية. */
export function isDemo() {
  return token === DEMO_TOKEN;
}
const isReviewEmail = (e?: string) => String(e || '').trim().toLowerCase() === REVIEW_EMAIL;
export function setUnauthorizedHandler(fn: () => void) {
  onUnauthorized = fn;
}

type Body = Record<string, string | number | boolean | null | undefined>;

type ReqOpts = { method?: string; form?: Body; json?: any; auth?: boolean; timeoutMs?: number };

/** Reads (GET) retry twice on network drops, rate limits and server errors; writes never repeat. */
export async function request<T = any>(path: string, opts: ReqOpts = {}): Promise<T> {
  if (isDemo()) {
    const d = demoResponse(path, (opts.method ?? 'GET').toUpperCase(), opts.form);
    if (d !== undefined) return d as T;
  }
  const isGet = (opts.method ?? 'GET').toUpperCase() === 'GET';
  for (let attempt = 0; ; attempt++) {
    try {
      return await requestOnce<T>(path, opts);
    } catch (e: any) {
      const retryable = e instanceof ApiError && (e.status === 0 || e.status === 429 || e.status >= 500);
      if (!isGet || !retryable || attempt >= 2) throw e;
      await new Promise((r) => setTimeout(r, attempt === 0 ? 700 : 1800));
    }
  }
}

async function requestOnce<T = any>(path: string, opts: ReqOpts): Promise<T> {
  const headers: Record<string, string> = {
    'Store-Identifier': STORE_ID,
    Accept: 'application/json',
    'Accept-Language': 'ar',
    currency: 'SAR',
  };
  if (token && !isDemo()) headers.Authorization = `Bearer ${token}`;
  let body: any;
  if (opts.form) {
    const fd = new FormData();
    Object.entries(opts.form).forEach(([k, v]) => {
      if (v !== undefined && v !== null) fd.append(k, String(v));
    });
    body = fd;
  } else if (opts.json !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(opts.json);
  }
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), opts.timeoutMs ?? 20000);
  let res: Response;
  try {
    res = await fetch(path.startsWith('http') ? path : API + path, {
      method: opts.method ?? 'GET',
      headers,
      body,
      signal: ctrl.signal,
    });
  } catch (e: any) {
    throw new ApiError(e?.name === 'AbortError' ? 'انتهت مهلة الاتصال، جرّب مرة ثانية' : 'تأكد من اتصالك بالإنترنت', 0);
  } finally {
    clearTimeout(timer);
  }
  const text = await res.text();
  let data: any = null;
  try {
    data = text ? parseJson(text) : null;
  } catch {
    data = null;
  }
  if (!res.ok || (data && data.success === false)) {
    const err = data?.error ?? {};
    const fields = err.fields as Record<string, string[]> | undefined;
    const first = fields ? Object.values(fields)[0]?.[0] : undefined;
    if (res.status === 401 || err.code === 'token_not_provided' || err.code === 'Unauthorized') {
      if (token && !isDemo() && onUnauthorized) onUnauthorized();
    }
    throw new ApiError(first || err.message || 'صار خطأ، جرّب مرة ثانية', res.status, fields, err.code);
  }
  return data as T;
}

/* ---------------- types ---------------- */
export type Money = { amount: number; currency: string } | number | null;
export type Category = { id: string; id_: number; name: string; url: string; image?: string | null; icon?: string | null; sub_categories?: Category[] };
export type ProductCard = {
  id: string | number;
  name: string;
  subtitle?: string | null;
  price: number;
  regular_price?: number | null;
  sale_price?: number | null;
  starting_price?: number | null;
  is_on_sale?: boolean;
  currency?: string;
  image?: { url?: string; alt?: string } | null;
  rating?: { count?: number; stars?: number } | null;
  sold_quantity?: number | null;
  is_available?: boolean;
  is_out_of_stock?: boolean;
  url?: string;
};
export type OptionValue = { id: number | string; name: string; additional_price?: number; is_out?: boolean; is_default?: number; image?: string };
export type ProductOption = {
  id: number | string;
  name: string;
  type: string;
  required: boolean;
  placeholder?: string | null;
  details?: OptionValue[];
};
export type ProductDetails = ProductCard & {
  description?: string;
  options?: ProductOption[];
  images?: { url: string; alt?: string }[];
  max_quantity?: number;
  quantity?: number;
  type?: string;
  category?: { id: number; name: string } | null;
};
export type CartItem = {
  id: string;
  product_id: number;
  name: string;
  quantity: number;
  price: { amount: number; currency: string };
  regular_price?: { amount: number; currency: string };
  image?: string;
  url?: string;
  hide_quantity?: boolean;
};
export type CartData = {
  items: CartItem[];
  cart_total?: number | { amount: number };
  total_before_discount?: number | { amount: number };
  coupon?: { code?: string; discount?: any } | null;
};

export const amount = (m: any): number => (m == null ? 0 : typeof m === 'number' ? m : Number(m.amount ?? 0));

/* ---------------- catalog ---------------- */
export async function getCategories(): Promise<Category[]> {
  return cached('cats', async () => {
    const r = await request<{ data: Category[] }>('products/categories');
    return r.data ?? [];
  });
}

export type Page<T> = { items: T[]; next: string | null };

export async function getProducts(params: { categoryId?: number | string; search?: string; source?: string; perPage?: number; next?: string | null }): Promise<Page<ProductCard>> {
  let path: string;
  if (params.next) path = params.next;
  else {
    const q: string[] = [`per_page=${params.perPage ?? 20}`];
    if (params.categoryId) q.push('source=categories', `source_value[]=${params.categoryId}`);
    else if (params.search) q.push('source=search', `source_value=${encodeURIComponent(params.search)}`);
    else q.push(`source=${params.source ?? 'latest'}`);
    path = `products?${q.join('&')}`;
  }
  const fetchPage = async () => {
    const r = await request<{ data: ProductCard[]; cursor?: { next?: string | null } }>(path);
    return { items: r.data ?? [], next: r.cursor?.next || null };
  };
  return params.search ? fetchPage() : cached('pl:' + path, fetchPage);
}

const productLoader = (id: string | number) => async () => {
  const r = await request<{ data: ProductDetails }>(`products/${id}/details?with[]=options&with[]=images&with[]=category`);
  return r.data;
};
export async function getProduct(id: string | number): Promise<ProductDetails> {
  return cached('p:' + id, productLoader(id));
}
export function prefetchProduct(id: string | number) {
  prefetch('p:' + id, productLoader(id));
}

/* ---------------- store pages (privacy, terms, refund) ---------------- */
export type StorePage = { id: number; name: string; content: string };
export async function getPage(id: string | number): Promise<StorePage> {
  return cached('pg:' + id, async () => {
    const r = await request<{ data: StorePage }>(`pages/${id}`);
    return r.data;
  });
}

/* ---------------- cart ---------------- */
export async function latestCart(): Promise<string> {
  const r = await request<{ data: { cart: { id: string } } }>('cart/latest');
  return String(r.data.cart.id);
}

export async function getCart(cartId: string): Promise<CartData> {
  const r = await request<{ data: CartData[] | CartData }>(`cart/${cartId}`);
  const d: any = Array.isArray(r.data) ? r.data[0] : r.data;
  return { ...d, items: d?.items ?? [] };
}

export async function addToCart(cartId: string, productId: string | number, quantity: number, options: Record<string, string>) {
  const form: Body = { quantity };
  Object.entries(options).forEach(([k, v]) => (form[`options[${k}]`] = v));
  return request<{ data: { cart: { count: number; total: any } } }>(`cart/${cartId}/item/${productId}/add`, { method: 'POST', form });
}

export async function updateCartItem(cartId: string, itemId: string, quantity: number) {
  return request(`cart/${cartId}/item/${itemId}`, { method: 'POST', form: { _method: 'PUT', quantity } });
}

export async function removeCartItem(cartId: string, itemId: string) {
  return request(`cart/${cartId}/item/${itemId}`, { method: 'DELETE' });
}

export async function applyCoupon(cartId: string, code: string) {
  return request(`cart/${cartId}/coupon`, { method: 'POST', form: { coupon: code } });
}

export async function removeCoupon(cartId: string) {
  return request(`cart/${cartId}/coupon`, { method: 'DELETE' });
}

export type NextStep = { to: 'checkout' | 'login' | 'refresh' | string; url?: string };
export async function cartStatus(cartId: string): Promise<{ active: boolean; next_step: NextStep }> {
  const r = await request<{ data: { active: boolean; next_step: NextStep } }>(`cart/${cartId}/status`);
  return r.data;
}

/* ---------------- auth ---------------- */
export type LoginType = 'email' | 'mobile';
export async function sendCode(type: LoginType, value: { email?: string; phone?: string; country_code?: string }) {
  if (type === 'email' && isReviewEmail(value.email)) return { success: true, data: { message: 'review' } };
  const form: Body = type === 'email' ? { email: value.email } : { phone: value.phone, country_code: value.country_code };
  return request(`auth/${type}/send_verification`, { method: 'POST', form });
}

export async function verifyCode(type: LoginType, value: { email?: string; phone?: string; country_code?: string }, code: string) {
  if (type === 'email' && isReviewEmail(value.email)) {
    if (code.trim() !== REVIEW_CODE) throw new ApiError('رمز التحقق غير صحيح', 422);
    return { success: true, case: 'authenticated', token: DEMO_TOKEN };
  }
  const form: Body = { code, ...(type === 'email' ? { email: value.email } : { phone: value.phone, country_code: value.country_code }) };
  return request<any>(`auth/${type}/verify`, { method: 'POST', form });
}

export async function register(data: { first_name: string; last_name: string; email?: string; phone?: string; country_code?: string; code: string; verified_by: LoginType }) {
  return request<any>('auth/register', { method: 'POST', form: data as any });
}

export async function getUser() {
  const r = await request<{ data: any }>('auth/user');
  return r.data;
}

/* ---------------- orders ---------------- */
export async function getOrders(next?: string | null) {
  const r = await request<{ data: any[]; cursor?: { next?: string | null } }>(next || 'orders?per_page=20');
  return { items: r.data ?? [], next: r.cursor?.next || null };
}

export async function getOrder(id: string | number) {
  const r = await request<{ data: any }>(`orders/${id}`);
  return r.data;
}

/* ---------------- account deletion (store data request) ---------------- */
export async function requestAccountDeletion() {
  return request<any>('account/data-request', { method: 'POST', form: { type: 'delete' } });
}
export async function verifyAccountDeletion(code: string) {
  return request<any>('account/data-request/verify', { method: 'POST', form: { code } });
}
