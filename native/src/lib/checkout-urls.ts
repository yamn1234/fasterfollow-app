/** Salla sends the shopper to a failure/cancel page when the bank declines or they back out. */
export function isFailed(url: string) {
  try {
    const u = new URL(url);
    const all = decodeURIComponent(u.pathname + u.search).toLowerCase();
    return /(payment|checkout|pay)[^?]*\/(fail|failed|failure|error|cancel|cancelled|canceled|declined)|[?&](status|result|payment_status)=(fail|failed|error|cancel|cancelled|canceled|declined)/.test(all);
  } catch {
    return false;
  }
}
