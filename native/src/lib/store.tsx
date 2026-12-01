import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import * as api from './api';

/* ---------------- auth ---------------- */
type User = { id?: number; first_name?: string; last_name?: string; email?: string; mobile?: string; phone?: string } | null;
type AuthCtx = {
  ready: boolean;
  user: User;
  loggedIn: boolean;
  signIn: (token: string) => Promise<void>;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
};
const Auth = createContext<AuthCtx>(null as any);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<User>(null);
  const [loggedIn, setLoggedIn] = useState(false);

  const signOut = useCallback(async () => {
    api.setToken(null);
    setUser(null);
    setLoggedIn(false);
    await SecureStore.deleteItemAsync('ff_token').catch(() => {});
    await SecureStore.deleteItemAsync('ff_cart').catch(() => {});
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const u = await api.getUser();
      setUser(u);
    } catch (e: any) {
      if (e?.status === 401) await signOut();
    }
  }, [signOut]);

  const signIn = useCallback(
    async (token: string) => {
      api.setToken(token);
      await SecureStore.setItemAsync('ff_token', token);
      setLoggedIn(true);
      await refreshUser();
    },
    [refreshUser]
  );

  useEffect(() => {
    api.setUnauthorizedHandler(() => {
      signOut();
    });
    (async () => {
      try {
        const t = await SecureStore.getItemAsync('ff_token');
        if (t) {
          api.setToken(t);
          setLoggedIn(true);
          refreshUser();
        }
      } finally {
        setReady(true);
      }
    })();
  }, [refreshUser, signOut]);

  const v = useMemo(() => ({ ready, user, loggedIn, signIn, signOut, refreshUser }), [ready, user, loggedIn, signIn, signOut, refreshUser]);
  return <Auth.Provider value={v}>{children}</Auth.Provider>;
}
export const useAuth = () => useContext(Auth);

/* ---------------- cart ---------------- */
type CartCtx = {
  cartId: string | null;
  cart: api.CartData | null;
  count: number;
  loading: boolean;
  ensureCart: () => Promise<string>;
  reload: () => Promise<void>;
  add: (productId: string | number, qty: number, options: Record<string, string>) => Promise<void>;
  setQty: (itemId: string, qty: number) => Promise<void>;
  remove: (itemId: string) => Promise<void>;
  reset: () => Promise<void>;
};
const Cart = createContext<CartCtx>(null as any);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { loggedIn, ready } = useAuth();
  const [cartId, setCartId] = useState<string | null>(null);
  const [cart, setCart] = useState<api.CartData | null>(null);
  const [loading, setLoading] = useState(false);
  const idRef = useRef<string | null>(null);

  const persist = async (id: string | null) => {
    idRef.current = id;
    setCartId(id);
    if (id) await SecureStore.setItemAsync('ff_cart', id).catch(() => {});
    else await SecureStore.deleteItemAsync('ff_cart').catch(() => {});
  };

  const ensureCart = useCallback(async () => {
    if (idRef.current) return idRef.current;
    const id = await api.latestCart();
    await persist(id);
    return id;
  }, []);

  const reload = useCallback(async () => {
    if (!idRef.current) {
      setCart(null);
      return;
    }
    setLoading(true);
    try {
      setCart(await api.getCart(idRef.current));
    } catch (e: any) {
      // cart finished (paid) or expired: start a fresh one next time
      if (e?.status === 404 || e?.status === 410 || e?.status === 403) {
        await persist(null);
        setCart(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  // restore on start; after login the store gives the customer's own latest cart
  useEffect(() => {
    if (!ready) return;
    (async () => {
      const saved = await SecureStore.getItemAsync('ff_cart').catch(() => null);
      if (loggedIn) {
        try {
          if (saved) await api.request(`cart/${saved}/assign?merge=1`, { method: 'POST' }).catch(() => {});
          const id = await api.latestCart();
          await persist(id);
        } catch {
          await persist(saved);
        }
      } else {
        idRef.current = saved;
        setCartId(saved);
      }
      await reload();
    })();
  }, [ready, loggedIn, reload]);

  const add = useCallback(
    async (productId: string | number, qty: number, options: Record<string, string>) => {
      let id = await ensureCart();
      try {
        await api.addToCart(id, productId, qty, options);
      } catch (e: any) {
        if (e?.status === 404 || e?.status === 410) {
          await persist(null);
          id = await ensureCart();
          await api.addToCart(id, productId, qty, options);
        } else throw e;
      }
      await reload();
    },
    [ensureCart, reload]
  );

  const setQty = useCallback(
    async (itemId: string, qty: number) => {
      if (!idRef.current) return;
      await api.updateCartItem(idRef.current, itemId, qty);
      await reload();
    },
    [reload]
  );

  const remove = useCallback(
    async (itemId: string) => {
      if (!idRef.current) return;
      await api.removeCartItem(idRef.current, itemId);
      await reload();
    },
    [reload]
  );

  const reset = useCallback(async () => {
    await persist(null);
    setCart(null);
  }, []);

  const count = (cart?.items ?? []).reduce((n, i) => n + (i.quantity || 1), 0);
  const v = useMemo(() => ({ cartId, cart, count, loading, ensureCart, reload, add, setQty, remove, reset }), [cartId, cart, count, loading, ensureCart, reload, add, setQty, remove, reset]);
  return <Cart.Provider value={v}>{children}</Cart.Provider>;
}
export const useCart = () => useContext(Cart);
