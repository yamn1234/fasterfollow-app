// isFailed lives in the screen file; re-implement import path-free by reading the module source
import { isFailed } from '../src/lib/checkout-urls';
const yes = ['https://fasterfollow.com/payment/failed', 'https://fasterfollow.com/checkout/cancel', 'https://pay.salla.sa/x?status=failed', 'https://fasterfollow.com/checkout-next/abc?payment_status=declined'];
const no = ['https://fasterfollow.com/checkout-next/abc', 'https://fasterfollow.com/payment/success', 'https://fasterfollow.com/thank-you/123'];
const ok = yes.every(isFailed) && !no.some(isFailed);
console.log(ok ? 'checkout-urls OK' : 'checkout-urls FAIL ' + JSON.stringify(yes.map(isFailed)) + JSON.stringify(no.map(isFailed)));
if (!ok) process.exit(1);
