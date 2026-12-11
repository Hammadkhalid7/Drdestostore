"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

export type CartItem = {
  href: string;
  name: string;
  brand: string;
  price: string;
  image: string;
  qty: number;
};

export type StockInfo = { stock: number; available: boolean };

export type CartResult = { qty: number; message?: string };

type CartContextValue = {
  items: CartItem[];
  hydrated: boolean;
  totalCount: number;
  addItem: (item: Omit<CartItem, "qty">, qty: number, stockInfo?: StockInfo) => CartResult;
  updateQty: (href: string, qty: number) => CartResult;
  removeItem: (href: string) => void;
  stockInfo: Record<string, StockInfo>;
  getMaxQty: (href: string) => number | undefined;
  refreshStock: (hrefs?: string[]) => void;
  notices: Record<string, string>;
  clearNotice: (href: string) => void;
  drawerOpen: boolean;
  closeDrawer: () => void;
  activeItem: CartItem | null;
};

const CartContext = createContext<CartContextValue | null>(null);

const STORAGE_KEY = "dr-desta-cart";

function limitOf(info: StockInfo | undefined): number | undefined {
  if (!info) return undefined;
  return info.available ? Math.max(0, info.stock) : 0;
}

function limitMessage(limit: number): string {
  return limit <= 0
    ? "This product is currently unavailable."
    : `Only ${limit} in stock — quantity limited to ${limit}.`;
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [stockInfo, setStockInfo] = useState<Record<string, StockInfo>>({});
  const [notices, setNotices] = useState<Record<string, string>>({});
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeHref, setActiveHref] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  // Refs hold the latest values so the quantity rules below run against
  // current data synchronously, whichever component calls them.
  const itemsRef = useRef<CartItem[]>([]);
  const stockRef = useRef<Record<string, StockInfo>>({});

  const commitItems = useCallback((next: CartItem[]) => {
    itemsRef.current = next;
    setItems(next);
  }, []);

  const commitStock = useCallback((next: Record<string, StockInfo>) => {
    stockRef.current = next;
    setStockInfo(next);
  }, []);

  const setNotice = useCallback((href: string, message: string | undefined) => {
    setNotices((prev) => {
      if (!message) {
        if (!(href in prev)) return prev;
        const { [href]: _removed, ...rest } = prev;
        void _removed;
        return rest;
      }
      return prev[href] === message ? prev : { ...prev, [href]: message };
    });
  }, []);

  const refreshStock = useCallback(
    (hrefs?: string[]) => {
      const targets = hrefs ?? itemsRef.current.map((i) => i.href);
      if (targets.length === 0) return;
      const params = new URLSearchParams();
      for (const h of targets) params.append("href", h);
      fetch(`/api/product-stock?${params.toString()}`)
        .then((res) => (res.ok ? res.json() : null))
        .then((json) => {
          if (!json?.ok || !json.stock) return;
          const fetched = json.stock as Record<string, StockInfo>;
          commitStock({ ...stockRef.current, ...fetched });

          // Existing cart lines above current stock are reduced to stock.
          // Lines for unavailable / out-of-stock products are left in place
          // and flagged in the cart UI (see getMaxQty).
          let changed = false;
          const next = itemsRef.current.map((item) => {
            const limit = limitOf(fetched[item.href]);
            if (limit !== undefined && limit > 0 && item.qty > limit) {
              changed = true;
              setNotice(
                item.href,
                `Quantity reduced to ${limit} — only ${limit} in stock.`
              );
              return { ...item, qty: limit };
            }
            return item;
          });
          if (changed) commitItems(next);
        })
        .catch(() => {
          // Stock could not be loaded; increases stay blocked until it can,
          // and the server re-verifies stock at checkout regardless.
        });
    },
    [commitItems, commitStock, setNotice]
  );

  // Hydrate from localStorage on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) commitItems(parsed);
      }
    } catch {
      // ignore corrupt storage
    }
    setHydrated(true);
    refreshStock();
  }, [commitItems, refreshStock]);

  // Persist on change
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore quota / privacy-mode errors
    }
  }, [items, hydrated]);

  const getMaxQty: CartContextValue["getMaxQty"] = (href) => limitOf(stockInfo[href]);

  const addItem: CartContextValue["addItem"] = (item, qty, info) => {
    if (info) commitStock({ ...stockRef.current, [item.href]: info });

    const existing = itemsRef.current.find((i) => i.href === item.href);
    const current = existing?.qty ?? 0;
    const limit = limitOf(stockRef.current[item.href]);
    const requested = Math.max(1, Math.floor(qty) || 1);

    let toAdd = requested;
    let message: string | undefined;
    if (limit !== undefined) {
      const room = limit - current;
      if (limit <= 0) {
        return { qty: current, message: limitMessage(0) };
      }
      if (room <= 0) {
        return {
          qty: current,
          message: `You already have the maximum available (${limit}) in your cart.`,
        };
      }
      if (requested > room) {
        toAdd = room;
        message =
          current > 0
            ? `Only ${limit} in stock — you have ${current} in your cart, so ${room} more ${room === 1 ? "was" : "were"} added.`
            : limitMessage(limit);
      }
    }

    const next = existing
      ? itemsRef.current.map((i) =>
          i.href === item.href ? { ...i, qty: i.qty + toAdd } : i
        )
      : [...itemsRef.current, { ...item, qty: toAdd }];
    commitItems(next);
    setNotice(item.href, undefined);
    setActiveHref(item.href);
    setDrawerOpen(true);
    if (limit === undefined) refreshStock([item.href]);
    return { qty: current + toAdd, message };
  };

  const updateQty: CartContextValue["updateQty"] = (href, qty) => {
    const existing = itemsRef.current.find((i) => i.href === href);
    if (!existing) return { qty: 0 };

    let next = Math.max(1, Math.floor(qty) || 1);
    let message: string | undefined;
    const limit = limitOf(stockRef.current[href]);

    if (next > existing.qty) {
      if (limit === undefined) {
        // Stock not known yet: never allow an increase on a guess.
        refreshStock([href]);
        return { qty: existing.qty, message: "Checking stock — please try again in a moment." };
      }
      if (limit <= 0) {
        return { qty: existing.qty, message: limitMessage(0) };
      }
      if (next > limit) {
        next = Math.max(existing.qty, limit);
        message = `Only ${limit} in stock — quantity limited to ${limit}.`;
      }
    }

    if (next !== existing.qty) {
      commitItems(
        itemsRef.current.map((i) => (i.href === href ? { ...i, qty: next } : i))
      );
    }
    setNotice(href, message);
    return { qty: next, message };
  };

  const removeItem: CartContextValue["removeItem"] = (href) => {
    commitItems(itemsRef.current.filter((i) => i.href !== href));
    setNotice(href, undefined);
  };

  const totalCount = items.reduce((sum, i) => sum + i.qty, 0);
  const activeItem = items.find((i) => i.href === activeHref) ?? null;

  return (
    <CartContext.Provider
      value={{
        items,
        hydrated,
        totalCount,
        addItem,
        updateQty,
        removeItem,
        stockInfo,
        getMaxQty,
        refreshStock,
        notices,
        clearNotice: (href) => setNotice(href, undefined),
        drawerOpen,
        closeDrawer: () => setDrawerOpen(false),
        activeItem,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within a CartProvider");
  return ctx;
}
