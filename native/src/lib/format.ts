export function price(n: number | null | undefined): string {
  const v = Number(n ?? 0);
  const s = Number.isInteger(v) ? String(v) : v.toFixed(2);
  return `${s} ر.س`;
}

const ENT: Record<string, string> = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&nbsp;': ' ', '&rlm;': '', '&lrm;': '' };
export function decode(s: string): string {
  return s
    .replace(/&(amp|lt|gt|quot|#39|nbsp|rlm|lrm);/g, (m) => ENT[m] ?? m)
    .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(Number(d)));
}

export type Block = { kind: 'h' | 'p' | 'li'; text: string };
/** Turns the store's product HTML into simple native blocks (headings, paragraphs, bullets). */
export function htmlToBlocks(html: string | undefined | null): Block[] {
  if (!html) return [];
  const s = html
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, '')
    .replace(/<table[\s\S]*?<\/table>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<h[1-6][^>]*>/gi, '\n@@H@@')
    .replace(/<\/h[1-6]>/gi, '\n')
    .replace(/<li[^>]*>/gi, '\n@@LI@@')
    .replace(/<\/(p|div|li|ul|ol|section)>/gi, '\n')
    .replace(/<[^>]+>/g, '');
  const out: Block[] = [];
  for (const raw of decode(s).split('\n')) {
    let line = raw.replace(/\s+/g, ' ').trim();
    if (!line) continue;
    if (line.startsWith('@@H@@')) {
      line = line.slice(5).trim();
      if (line) out.push({ kind: 'h', text: line });
    } else if (line.startsWith('@@LI@@')) {
      line = line.slice(6).trim();
      if (line) out.push({ kind: 'li', text: line });
    } else out.push({ kind: 'p', text: line.replace(/@@(H|LI)@@/g, '') });
  }
  return out;
}
