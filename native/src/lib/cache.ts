// Loaded lazily so the module also runs under Node (CI contract tests) without React Native.
let AS: { getItem(k: string): Promise<string | null>; setItem(k: string, v: string): Promise<void> } | null = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  AS = require('@react-native-async-storage/async-storage').default;
} catch {
  AS = null;
}
const AsyncStorage = {
  getItem: (k: string) => (AS ? AS.getItem(k) : Promise.resolve(null)),
  setItem: (k: string, v: string) => (AS ? AS.setItem(k, v) : Promise.resolve()),
};

// Stale-while-revalidate cache for catalog reads: screens open instantly from the last copy
// (memory, then disk) while a fresh copy loads in the background.
type Entry = { t: number; v: any };
const mem = new Map<string, Entry>();
const inflight = new Map<string, Promise<any>>();
const PREFIX = 'ffc1_';
const FRESH = 5 * 60 * 1000;
const MAX_AGE = 3 * 24 * 60 * 60 * 1000;

function load<T>(key: string, loader: () => Promise<T>): Promise<T> {
  let p = inflight.get(key);
  if (!p) {
    p = loader()
      .then((v) => {
        const e = { t: Date.now(), v };
        mem.set(key, e);
        AsyncStorage.setItem(PREFIX + key, JSON.stringify(e)).catch(() => {});
        return v;
      })
      .finally(() => inflight.delete(key));
    inflight.set(key, p);
  }
  return p;
}

export async function cached<T>(key: string, loader: () => Promise<T>): Promise<T> {
  const m = mem.get(key);
  if (m && Date.now() - m.t < FRESH) return m.v;
  if (m) {
    load(key, loader).catch(() => {});
    return m.v;
  }
  try {
    const raw = await AsyncStorage.getItem(PREFIX + key);
    if (raw) {
      const e: Entry = JSON.parse(raw);
      if (Date.now() - e.t < MAX_AGE) {
        mem.set(key, e);
        if (Date.now() - e.t >= FRESH) load(key, loader).catch(() => {});
        return e.v;
      }
    }
  } catch {}
  return load(key, loader);
}

/** Start loading in the background (e.g. when a finger touches a product card). */
export function prefetch(key: string, loader: () => Promise<any>) {
  const m = mem.get(key);
  if (m && Date.now() - m.t < FRESH) return;
  load(key, loader).catch(() => {});
}
