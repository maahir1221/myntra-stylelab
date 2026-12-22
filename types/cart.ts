/**
 * Client-side shopping bag domain types for Myntra StyleLab.
 *
 * Cart items store a display snapshot of the selected product & variants so the
 * bag remains readable in browser-local storage even if the product repository
 * is temporarily unavailable.
 */

export interface CartItemImage {
  readonly src: string;
  readonly alt: string;
  readonly width: number;
  readonly height: number;
}

export interface CartItem {
  /** Stable unique line ID derived from productId + selected size + selected colour. */
  readonly cartItemId: string;
  readonly productId: string;
  readonly slug: string;
  readonly name: string;
  readonly brand: string;
  readonly image: CartItemImage | null;
  readonly unitPriceInr: number;
  readonly selectedSize?: string;
  readonly selectedColour?: string;
  readonly quantity: number;
}

export interface AddCartItemInput {
  readonly productId: string;
  readonly slug: string;
  readonly name: string;
  readonly brand: string;
  readonly image: CartItemImage | null;
  readonly unitPriceInr: number;
  readonly selectedSize?: string;
  readonly selectedColour?: string;
  readonly quantity?: number;
}

export interface StoredCartPayload {
  readonly version: 1;
  readonly items: readonly CartItem[];
}

export interface CartContextValue {
  readonly cartItems: readonly CartItem[];
  readonly itemCount: number;
  readonly subtotal: number;
  /** True only after the client store has synced past SSR hydration. */
  readonly isHydrated: boolean;
  addItem: (item: AddCartItemInput) => void;
  removeItem: (cartItemId: string) => void;
  updateQuantity: (cartItemId: string, quantity: number) => void;
  clearCart: () => void;
}
