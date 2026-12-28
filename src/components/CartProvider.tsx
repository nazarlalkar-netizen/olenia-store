'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from 'react';
import type { Product } from '@/data/products';

export interface CartItem {
  product: Product;
  quantity: number;
}

interface CartContextValue {
  items: CartItem[];
  isCartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addItem: (product: Product, quantity?: number) => void;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  totalCount: number;
  fixedSubtotal: number;
  hasPriceOnRequest: boolean;
  toastMessage: string | null;
}

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = 'olenia_cart_v1';
const CART_EVENT = 'olenia-cart-change';
const EMPTY_STRING = '[]';

function subscribeCartStore(callback: () => void): () => void {
  const handleStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY || e.key === null) callback();
  };
  window.addEventListener('storage', handleStorage);
  window.addEventListener(CART_EVENT, callback);
  return () => {
    window.removeEventListener('storage', handleStorage);
    window.removeEventListener(CART_EVENT, callback);
  };
}

function getCartSnapshot(): string {
  try {
    return window.localStorage.getItem(STORAGE_KEY) ?? EMPTY_STRING;
  } catch {
    return EMPTY_STRING;
  }
}

function getServerCartSnapshot(): string {
  return EMPTY_STRING;
}

function writeCartCompact(compact: Array<{ id: string; quantity: number }>) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(compact));
    window.dispatchEvent(new Event(CART_EVENT));
  } catch {
    // Ігноруємо обмеження localStorage
  }
}

export function CartProvider({
  children,
  catalogProducts,
}: {
  children: React.ReactNode;
  catalogProducts: Product[];
}) {
  const rawCart = useSyncExternalStore(
    subscribeCartStore,
    getCartSnapshot,
    getServerCartSnapshot
  );

  const items = useMemo<CartItem[]>(() => {
    try {
      const parsed = JSON.parse(rawCart) as Array<{ id: string; quantity: number }>;
      if (!Array.isArray(parsed)) return [];
      return parsed
        .map((entry) => {
          const product = catalogProducts.find((p) => p.id === entry.id);
          if (!product) return null;
          return {
            product,
            quantity: Math.max(1, Math.min(99, Number(entry.quantity) || 1)),
          };
        })
        .filter((item): item is CartItem => Boolean(item));
    } catch {
      return [];
    }
  }, [rawCart, catalogProducts]);

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const openCart = useCallback(() => setIsCartOpen(true), []);
  const closeCart = useCallback(() => setIsCartOpen(false), []);

  const addItem = useCallback(
    (product: Product, quantity = 1) => {
      const existing = items.find((i) => i.product.id === product.id);
      const next = existing
        ? items.map((i) =>
            i.product.id === product.id
              ? {
                  id: i.product.id,
                  quantity: Math.min(99, i.quantity + quantity),
                }
              : { id: i.product.id, quantity: i.quantity }
          )
        : [
            ...items.map((i) => ({ id: i.product.id, quantity: i.quantity })),
            { id: product.id, quantity: Math.max(1, quantity) },
          ];
      writeCartCompact(next);
      setToastMessage(`«${product.name}» додано до кошика`);
    },
    [items]
  );

  const removeItem = useCallback(
    (productId: string) => {
      const next = items
        .filter((i) => i.product.id !== productId)
        .map((i) => ({ id: i.product.id, quantity: i.quantity }));
      writeCartCompact(next);
    },
    [items]
  );

  const updateQuantity = useCallback(
    (productId: string, quantity: number) => {
      if (quantity <= 0) {
        const next = items
          .filter((i) => i.product.id !== productId)
          .map((i) => ({ id: i.product.id, quantity: i.quantity }));
        writeCartCompact(next);
        return;
      }
      const next = items.map((i) =>
        i.product.id === productId
          ? { id: i.product.id, quantity: Math.min(99, Math.round(quantity)) }
          : { id: i.product.id, quantity: i.quantity }
      );
      writeCartCompact(next);
    },
    [items]
  );

  const clearCart = useCallback(() => {
    writeCartCompact([]);
  }, []);

  const { totalCount, fixedSubtotal, hasPriceOnRequest } = useMemo(() => {
    let count = 0;
    let sum = 0;
    let priceUnknown = false;
    for (const item of items) {
      count += item.quantity;
      if (item.product.price !== null) {
        sum += item.product.price * item.quantity;
      } else {
        priceUnknown = true;
      }
    }
    return {
      totalCount: count,
      fixedSubtotal: sum,
      hasPriceOnRequest: priceUnknown,
    };
  }, [items]);

  const value = useMemo(
    () => ({
      items,
      isCartOpen,
      openCart,
      closeCart,
      addItem,
      removeItem,
      updateQuantity,
      clearCart,
      totalCount,
      fixedSubtotal,
      hasPriceOnRequest,
      toastMessage,
    }),
    [
      items,
      isCartOpen,
      openCart,
      closeCart,
      addItem,
      removeItem,
      updateQuantity,
      clearCart,
      totalCount,
      fixedSubtotal,
      hasPriceOnRequest,
      toastMessage,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart має використовуватися всередині CartProvider');
  }
  return ctx;
}
