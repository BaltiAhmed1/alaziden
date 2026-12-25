import React, { createContext, useContext, useEffect, useMemo, useState } from "react";

export type CartItem = {
  key: string;
  productId: number;
  name: string;
  price: number;
  stock: number;
  category?: string;
  collection?: string | null;
  image?: string;
  size?: string;
  color?: string;
  quantity: number;
};

type AddItemInput = {
  id: number;
  name: string;
  price: number;
  stock: number;
  category?: string;
  collection?: string | null;
  images?: string[];
  size?: string;
  color?: string;
};

type CartContextValue = {
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  isDrawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  addItem: (product: AddItemInput, quantity?: number, openAfter?: boolean) => void;
  updateQuantity: (key: string, quantity: number) => void;
  removeItem: (key: string) => void;
  clearCart: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = "protagonist_atelier_cart_v2";

export function makeCartKey(productId: number, size?: string, color?: string): string {
  return `${productId}__${(size || "").trim().toLowerCase()}__${(color || "").trim().toLowerCase()}`;
}

function clampQuantity(quantity: number, stock: number): number {
  const max = Math.max(stock, 0);
  if (max === 0) return 0;
  return Math.max(1, Math.min(quantity, max));
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setItems(
            parsed.filter(
              (item) =>
                item &&
                typeof item.productId === "number" &&
                typeof item.price === "number" &&
                typeof item.quantity === "number" &&
                item.quantity > 0
            )
          );
        }
      }
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items, hydrated]);

  const addItem = (product: AddItemInput, quantity = 1, openAfter = false) => {
    const stock = Math.max(0, Number(product.stock) || 0);
    if (stock === 0) return;

    const key = makeCartKey(product.id, product.size, product.color);
    const image = Array.isArray(product.images) ? product.images[0] : undefined;

    setItems((prev) => {
      const existing = prev.find((item) => item.key === key);
      if (existing) {
        return prev.map((item) =>
          item.key === key
            ? {
                ...item,
                stock,
                price: Number(product.price),
                quantity: clampQuantity(item.quantity + quantity, stock),
              }
            : item
        );
      }
      return [
        ...prev,
        {
          key,
          productId: product.id,
          name: product.name,
          price: Number(product.price),
          stock,
          category: product.category,
          collection: product.collection,
          image,
          size: product.size?.trim() || undefined,
          color: product.color?.trim() || undefined,
          quantity: clampQuantity(quantity, stock),
        },
      ];
    });

    if (openAfter) setIsDrawerOpen(true);
  };

  const updateQuantity = (key: string, quantity: number) => {
    setItems((prev) =>
      prev
        .map((item) => {
          if (item.key !== key) return item;
          if (quantity <= 0) return { ...item, quantity: 0 };
          return { ...item, quantity: clampQuantity(quantity, item.stock) };
        })
        .filter((item) => item.quantity > 0)
    );
  };

  const removeItem = (key: string) => {
    setItems((prev) => prev.filter((item) => item.key !== key));
  };

  const clearCart = () => setItems([]);

  const value = useMemo<CartContextValue>(() => {
    const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
    const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    return {
      items,
      itemCount,
      subtotal,
      isDrawerOpen,
      openDrawer: () => setIsDrawerOpen(true),
      closeDrawer: () => setIsDrawerOpen(false),
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
    };
  }, [items, isDrawerOpen]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
