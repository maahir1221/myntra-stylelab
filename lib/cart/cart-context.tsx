"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type {
  AddCartItemInput,
  CartContextValue,
  CartItem,
  CartItemImage,
  StoredCartPayload,
} from "@/types/cart";

/**
 * Browser-local persistence key (versioned for future schema migrations).
 * NOTE: This is browser-local persistence only — NOT a backend or
 * account-synchronised shopping cart.
 */
export const CART_STORAGE_KEY = "myntra-stylelab:cart:v1";

const EMPTY_CART_ITEMS: readonly CartItem[] = [];
const MAX_QUANTITY_PER_LINE = 99;

const listeners = new Set<() => void>();
let memoryItems: readonly CartItem[] = EMPTY_CART_ITEMS;
let lastRawStorage: string | null | undefined = undefined;
let storageListenerAttached = false;

function emitChange() {
  for (const listener of listeners) {
    listener();
  }
}

export function createCartItemId(
  productId: string,
  selectedSize?: string,
  selectedColour?: string,
): string {
  const sizeKey = (selectedSize ?? "").trim().toLowerCase() || "default";
  const colourKey = (selectedColour ?? "").trim().toLowerCase() || "default";
  return `${productId.trim()}::size=${sizeKey}::colour=${colourKey}`;
}

function isValidImage(value: unknown): value is CartItemImage {
  if (!value || typeof value !== "object") return false;
  const img = value as Record<string, unknown>;
  return (
    typeof img.src === "string" &&
    img.src.trim().length > 0 &&
    typeof img.alt === "string" &&
    typeof img.width === "number" &&
    Number.isFinite(img.width) &&
    img.width > 0 &&
    typeof img.height === "number" &&
    Number.isFinite(img.height) &&
    img.height > 0
  );
}

function sanitizeCartItem(raw: unknown): CartItem | null {
  if (!raw || typeof raw !== "object") return null;
  const entry = raw as Record<string, unknown>;

  const productId =
    typeof entry.productId === "string" ? entry.productId.trim() : "";
  const slug = typeof entry.slug === "string" ? entry.slug.trim() : "";
  const name = typeof entry.name === "string" ? entry.name.trim() : "";
  const brand = typeof entry.brand === "string" ? entry.brand.trim() : "";
  const unitPriceInr =
    typeof entry.unitPriceInr === "number" &&
    Number.isFinite(entry.unitPriceInr) &&
    entry.unitPriceInr >= 0
      ? entry.unitPriceInr
      : NaN;
  const quantity =
    typeof entry.quantity === "number" &&
    Number.isInteger(entry.quantity) &&
    entry.quantity >= 1
      ? Math.min(entry.quantity, MAX_QUANTITY_PER_LINE)
      : NaN;

  if (
    !productId ||
    !slug ||
    !name ||
    !brand ||
    !Number.isFinite(unitPriceInr) ||
    !Number.isFinite(quantity)
  ) {
    return null;
  }

  const selectedSize =
    typeof entry.selectedSize === "string" && entry.selectedSize.trim()
      ? entry.selectedSize.trim()
      : undefined;
  const selectedColour =
    typeof entry.selectedColour === "string" && entry.selectedColour.trim()
      ? entry.selectedColour.trim()
      : undefined;

  const cartItemId = createCartItemId(productId, selectedSize, selectedColour);
  const image = isValidImage(entry.image)
    ? {
        src: entry.image.src.trim(),
        alt: entry.image.alt,
        width: entry.image.width,
        height: entry.image.height,
      }
    : null;

  return {
    cartItemId,
    productId,
    slug,
    name,
    brand,
    image,
    unitPriceInr,
    ...(selectedSize ? { selectedSize } : {}),
    ...(selectedColour ? { selectedColour } : {}),
    quantity,
  };
}

function parseStoredCart(raw: string | null): readonly CartItem[] {
  if (!raw) return EMPTY_CART_ITEMS;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return EMPTY_CART_ITEMS;
    const payload = parsed as Partial<StoredCartPayload>;
    if (payload.version !== 1 || !Array.isArray(payload.items)) {
      return EMPTY_CART_ITEMS;
    }

    const deduped = new Map<string, CartItem>();
    for (const candidate of payload.items) {
      const sanitized = sanitizeCartItem(candidate);
      if (!sanitized) continue;
      const existing = deduped.get(sanitized.cartItemId);
      if (existing) {
        deduped.set(sanitized.cartItemId, {
          ...existing,
          quantity: Math.min(
            existing.quantity + sanitized.quantity,
            MAX_QUANTITY_PER_LINE,
          ),
        });
      } else {
        deduped.set(sanitized.cartItemId, sanitized);
      }
    }

    return deduped.size > 0 ? Array.from(deduped.values()) : EMPTY_CART_ITEMS;
  } catch {
    return EMPTY_CART_ITEMS;
  }
}

function readClientSnapshot(): readonly CartItem[] {
  if (typeof window === "undefined") {
    return EMPTY_CART_ITEMS;
  }

  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (raw === lastRawStorage) {
      return memoryItems;
    }
    lastRawStorage = raw;
    memoryItems = parseStoredCart(raw);
    return memoryItems;
  } catch {
    return memoryItems;
  }
}

function getServerSnapshot(): readonly CartItem[] {
  return EMPTY_CART_ITEMS;
}

function writeCartItems(nextItems: readonly CartItem[]) {
  memoryItems = nextItems.length > 0 ? nextItems : EMPTY_CART_ITEMS;

  if (typeof window !== "undefined") {
    try {
      const payload: StoredCartPayload = {
        version: 1,
        items: memoryItems,
      };
      const serialized = JSON.stringify(payload);
      window.localStorage.setItem(CART_STORAGE_KEY, serialized);
      lastRawStorage = serialized;
    } catch {
      // Storage may be disabled or full; keep session state alive in memory.
      lastRawStorage = undefined;
    }
  }

  emitChange();
}

function handleStorageEvent(event: StorageEvent) {
  if (event.key !== CART_STORAGE_KEY && event.key !== null) return;
  lastRawStorage = undefined;
  readClientSnapshot();
  emitChange();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);

  if (typeof window !== "undefined" && !storageListenerAttached) {
    window.addEventListener("storage", handleStorageEvent);
    storageListenerAttached = true;
  }

  return () => {
    listeners.delete(listener);
    if (
      listeners.size === 0 &&
      typeof window !== "undefined" &&
      storageListenerAttached
    ) {
      window.removeEventListener("storage", handleStorageEvent);
      storageListenerAttached = false;
    }
  };
}

function subscribeNoop(): () => void {
  return () => {};
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const cartItems = useSyncExternalStore(
    subscribe,
    readClientSnapshot,
    getServerSnapshot,
  );
  const isHydrated = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  );

  const addItem = useCallback((input: AddCartItemInput) => {
    const qtyToAdd =
      typeof input.quantity === "number" &&
      Number.isInteger(input.quantity) &&
      input.quantity >= 1
        ? input.quantity
        : 1;

    const sanitized = sanitizeCartItem({
      ...input,
      quantity: qtyToAdd,
    });
    if (!sanitized) return;

    const current = readClientSnapshot();
    const existingIndex = current.findIndex(
      (item) => item.cartItemId === sanitized.cartItemId,
    );

    if (existingIndex >= 0) {
      const updated = current.map((item, idx) =>
        idx === existingIndex
          ? {
              ...item,
              quantity: Math.min(
                item.quantity + sanitized.quantity,
                MAX_QUANTITY_PER_LINE,
              ),
            }
          : item,
      );
      writeCartItems(updated);
    } else {
      writeCartItems([...current, sanitized]);
    }
  }, []);

  const removeItem = useCallback((cartItemId: string) => {
    const current = readClientSnapshot();
    const next = current.filter((item) => item.cartItemId !== cartItemId);
    if (next.length !== current.length) {
      writeCartItems(next);
    }
  }, []);

  const updateQuantity = useCallback((cartItemId: string, quantity: number) => {
    if (!Number.isFinite(quantity)) return;
    const clamped = Math.min(
      Math.max(1, Math.round(quantity)),
      MAX_QUANTITY_PER_LINE,
    );

    const current = readClientSnapshot();
    const next = current.map((item) =>
      item.cartItemId === cartItemId ? { ...item, quantity: clamped } : item,
    );
    writeCartItems(next);
  }, []);

  const clearCart = useCallback(() => {
    writeCartItems(EMPTY_CART_ITEMS);
  }, []);

  const value = useMemo<CartContextValue>(() => {
    let itemCount = 0;
    let subtotal = 0;
    for (const item of cartItems) {
      itemCount += item.quantity;
      subtotal += item.unitPriceInr * item.quantity;
    }

    return {
      cartItems,
      itemCount,
      subtotal,
      isHydrated,
      addItem,
      removeItem,
      updateQuantity,
      clearCart,
    };
  }, [cartItems, isHydrated, addItem, removeItem, updateQuantity, clearCart]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within a CartProvider.");
  }
  return ctx;
}
