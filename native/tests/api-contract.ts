/* Live contract test against the real Salla storefront API (run in CI): npx tsx tests/api-contract.ts */
import * as api from '../src/lib/api';

function ok(cond: any, msg: string) {
  if (!cond) {
    console.error('FAIL:', msg);
    process.exit(1);
  }
  console.log('PASS:', msg);
}

(async () => {
  for (const id of ['1890006248', '651826671', '1583532397']) {
    const pg = await api.getPage(id);
    ok(pg && pg.name && (pg.content || '').length > 300, `store page ${id} (${pg?.name}) loads natively`);
  }
  const cats = await api.getCategories();
  ok(cats.length > 5, `categories loaded (${cats.length})`);
  const tiktok = await api.getProducts({ categoryId: 1832009303, perPage: 5 });
  ok(tiktok.items.length > 0, `tiktok category products (${tiktok.items.length})`);
  ok(typeof tiktok.items[0].price === 'number', 'product price is a number');
  const search = await api.getProducts({ search: 'مشاهدات', perPage: 5 });
  ok(search.items.length > 0, `search works (${search.items.length})`);
  const latest = await api.getProducts({ source: 'latest', perPage: 5 });
  ok(latest.items.length > 0, 'latest products');
  const sales = await api.getProducts({ source: 'sales', perPage: 5 }).catch((e) => ({ items: [], err: e.message }));
  console.log('INFO: best sellers count', sales.items.length);
  const p = await api.getProduct(448533154);
  ok((p.options ?? []).length >= 2, 'product options loaded');
  const choice = p.options!.find((o) => (o.details ?? []).length > 1)!;
  const text = p.options!.find((o) => !(o.details ?? []).length)!;
  ok(choice && text, 'has a package choice and a text field');
  const cartId = await api.latestCart();
  ok(/^\d{16,}$/.test(cartId), `cart id kept exact (${cartId})`);
  const v = choice.details![1];
  await api.addToCart(cartId, p.id, 1, { [String(choice.id)]: String(v.id), [String(text.id)]: 'https://www.tiktok.com/@fasterfollow/video/7300000000000000000' });
  const cart = await api.getCart(cartId);
  ok(cart.items.length === 1, 'item in cart');
  const expect = Number(p.price) + Number(v.additional_price || 0);
  ok(api.amount(cart.items[0].price) === expect, `cart price ${api.amount(cart.items[0].price)} = base + package (${expect})`);
  await api.updateCartItem(cartId, cart.items[0].id, 2);
  const cart2 = await api.getCart(cartId);
  ok(cart2.items[0].quantity === 2, 'quantity update');
  const st = await api.cartStatus(cartId);
  ok(st.next_step && (st.next_step.to === 'checkout' || st.next_step.to === 'login'), `checkout step: ${st.next_step?.to}`);
  if (st.next_step.url) ok(/^https:\/\/fasterfollow\.com\//.test(st.next_step.url), 'checkout url on fasterfollow.com');
  await api.removeCartItem(cartId, cart.items[0].id);
  const cart3 = await api.getCart(cartId);
  ok(cart3.items.length === 0, 'remove item');
  try {
    await api.applyCoupon(cartId, 'NOPE-INVALID-123');
    console.log('INFO: invalid coupon accepted?');
  } catch (e: any) {
    ok(e instanceof api.ApiError, `invalid coupon rejected with message: ${e.message}`);
  }
  try {
    await api.getOrders();
    ok(false, 'orders without login should fail');
  } catch (e: any) {
    ok(e.status === 400 || e.status === 401, 'orders require login');
  }
  console.log('ALL API CONTRACT TESTS PASSED');
})().catch((e) => {
  console.error('FAIL (exception):', e?.message, e?.status, e?.fields);
  process.exit(1);
});
