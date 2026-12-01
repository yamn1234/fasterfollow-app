import { tokenFrom, authCase } from '../src/lib/auth-parse';
const tok = 'eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.payload.sig';
const real = { status: 200, success: true, data: [], case: 'authenticated', customer: { name: 'x' }, token: tok, refresh_token: 'r' };
const nested = { data: { case: 'authenticated', token: tok } };
const fresh = { status: 200, data: [], case: 'new_customer' };
const ok = tokenFrom(real) === tok && tokenFrom(nested) === tok && tokenFrom(fresh) === null && authCase(real) === 'authenticated' && authCase(fresh) === 'new_customer';
console.log(ok ? 'auth-parse OK' : 'auth-parse FAIL');
if (!ok) process.exit(1);
