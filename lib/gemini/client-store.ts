/**
 * Shared client-side demo store for the redesigned Gemini frontend.
 * Strictly separated from live Supabase APIs (used only for local demo cart badge,
 * local saved outfits preview, and local demo order history when Supabase is unconfigured).
 */

export interface DemoCartEntry {
  id: string;
  productId: string;
  title: string;
  brand: string;
  imageUrl: string;
  sizeLabel: string;
  unitPricePaise: number;
  quantity: number;
  lineTotalPaise: number;
}

export interface DemoOrderRecord {
  id: string;
  orderNumber: string;
  status: string;
  subtotalPaise: number;
  shippingPaise: number;
  totalPaise: number;
  shippingName: string;
  placedAt: string;
  items: Array<DemoCartEntry & { feedbackSubmitted: boolean }>;
}

const CART_KEY = "stylelab:gemini-cart:v1";
const ORDERS_KEY = "stylelab:gemini-orders:v1";
const SAVED_KEY = "stylelab:gemini-saved:v1";

const badgeListeners = new Set<() => void>();
let cachedCount = 0;

function emitBadge() {
  for (const fn of badgeListeners) fn();
}

export function subscribeCartBadge(listener: () => void): () => void {
  badgeListeners.add(listener);
  return () => badgeListeners.delete(listener);
}

export function getCartBadgeSnapshot(): number {
  return cachedCount;
}

export function getServerCartBadgeSnapshot(): number {
  return 0;
}

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage errors
  }
}

export function getDemoCartItems(): DemoCartEntry[] {
  const items = read<DemoCartEntry[]>(CART_KEY, []);
  const next = items.reduce((sum, i) => sum + i.quantity, 0);
  if (next !== cachedCount) {
    cachedCount = next;
    emitBadge();
  }
  return items;
}

export function addDemoCartEntry(entry: Omit<DemoCartEntry, "id" | "lineTotalPaise">): DemoCartEntry[] {
  const items = read<DemoCartEntry[]>(CART_KEY, []);
  const id = `${entry.productId}:${entry.sizeLabel}`;
  const existing = items.find((i) => i.id === id);
  const nextItems = existing
    ? items.map((i) =>
        i.id === id
          ? {
              ...i,
              quantity: Math.min(10, i.quantity + entry.quantity),
              lineTotalPaise: i.unitPricePaise * Math.min(10, i.quantity + entry.quantity),
            }
          : i
      )
    : [
        ...items,
        {
          ...entry,
          id,
          lineTotalPaise: entry.unitPricePaise * entry.quantity,
        },
      ];
  write(CART_KEY, nextItems);
  cachedCount = nextItems.reduce((sum, i) => sum + i.quantity, 0);
  emitBadge();
  return nextItems;
}

export function updateDemoCartQty(id: string, qty: number): DemoCartEntry[] {
  const items = read<DemoCartEntry[]>(CART_KEY, []);
  const nextItems = items
    .map((i) =>
      i.id === id
        ? { ...i, quantity: Math.max(1, Math.min(10, qty)), lineTotalPaise: i.unitPricePaise * Math.max(1, Math.min(10, qty)) }
        : i
    );
  write(CART_KEY, nextItems);
  cachedCount = nextItems.reduce((sum, i) => sum + i.quantity, 0);
  emitBadge();
  return nextItems;
}

export function removeDemoCartEntry(id: string): DemoCartEntry[] {
  const items = read<DemoCartEntry[]>(CART_KEY, []).filter((i) => i.id !== id);
  write(CART_KEY, items);
  cachedCount = items.reduce((sum, i) => sum + i.quantity, 0);
  emitBadge();
  return items;
}

export function clearDemoCartEntries(): void {
  write(CART_KEY, []);
  cachedCount = 0;
  emitBadge();
}

export function getDemoOrderRecords(): DemoOrderRecord[] {
  return read<DemoOrderRecord[]>(ORDERS_KEY, []);
}

export function saveDemoOrderRecord(order: DemoOrderRecord): DemoOrderRecord[] {
  const next = [order, ...getDemoOrderRecords()];
  write(ORDERS_KEY, next);
  clearDemoCartEntries();
  return next;
}

export function markDemoFeedbackSubmitted(orderId: string, itemId: string): DemoOrderRecord[] {
  const next = getDemoOrderRecords().map((o) =>
    o.id === orderId
      ? {
          ...o,
          items: o.items.map((i) =>
            i.id === itemId ? { ...i, feedbackSubmitted: true } : i
          ),
        }
      : o
  );
  write(ORDERS_KEY, next);
  return next;
}

export interface DemoSavedOutfit {
  id: string;
  title: string;
  occasion: string;
  totalPricePaise: number;
  shareToken: string;
  items: Array<{ slot: string; productId: string; title: string; brand: string; image: string; pricePaise: number }>;
  createdAt: string;
}

export function getDemoSavedOutfits(): DemoSavedOutfit[] {
  return read<DemoSavedOutfit[]>(SAVED_KEY, []);
}

export function addDemoSavedOutfit(outfit: DemoSavedOutfit): DemoSavedOutfit[] {
  const next = [outfit, ...getDemoSavedOutfits()];
  write(SAVED_KEY, next);
  return next;
}

export function createDemoOrderFromCart(
  items: DemoCartEntry[],
  shippingName: string,
  subtotalPaise: number,
  shippingPaise: number,
  totalPaise: number
): DemoOrderRecord {
  const orderNum = `SL-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
  const order: DemoOrderRecord = {
    id: `ord-${crypto.randomUUID()}`,
    orderNumber: orderNum,
    status: "confirmed",
    subtotalPaise,
    shippingPaise,
    totalPaise,
    shippingName: shippingName.trim() || "StyleLab Guest",
    placedAt: new Date().toISOString(),
    items: items.map((i) => ({ ...i, feedbackSubmitted: false })),
  };
  saveDemoOrderRecord(order);
  return order;
}

export function createDemoSavedOutfit(input: {
  title: string;
  occasion: string;
  totalPricePaise: number;
  items: DemoSavedOutfit["items"];
}): DemoSavedOutfit {
  const token = `demo-${crypto.randomUUID().slice(0, 8)}`;
  const outfit: DemoSavedOutfit = {
    id: `saved-${crypto.randomUUID()}`,
    title: input.title.trim() || "Untitled Look",
    occasion: input.occasion,
    totalPricePaise: input.totalPricePaise,
    shareToken: token,
    items: input.items,
    createdAt: new Date().toISOString(),
  };
  addDemoSavedOutfit(outfit);
  return outfit;
}
