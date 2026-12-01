// Salla returns the token at the top level ({ case, token, customer, data: [] })
// and sometimes inside data ({ data: { case, token } }). Accept both.
export function tokenFrom(r: any): string | null {
  const pick = (t: any): string | null =>
    typeof t === 'string' && t.length > 20 ? t : t && typeof t === 'object' ? pick(t.access_token ?? t.token) : null;
  for (const t of [r?.token, r?.access_token, r?.data?.token, r?.data?.access_token, r?.data?.data?.token]) {
    const v = pick(t);
    if (v) return v;
  }
  return null;
}

export function authCase(r: any): string | null {
  return r?.case ?? r?.data?.case ?? null;
}
