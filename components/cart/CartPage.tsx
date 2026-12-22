"use client";

import Image from "next/image";
import Link from "next/link";
import { useId, useState } from "react";
import { useCart } from "@/lib/cart/cart-context";
import { formatInr } from "@/lib/utils/format";

function MinusIcon() {
  return (
    <svg
      width="13"
      height="13"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M3.5 8h9" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg
      width="13"
      height="13"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M3.5 8h9" />
      <path d="M8 3.5v9" />
    </svg>
  );
}

export function CartPage() {
  const {
    cartItems,
    itemCount,
    subtotal,
    isHydrated,
    removeItem,
    updateQuantity,
    clearCart,
  } = useCart();
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const headingId = useId();
  const summaryHeadingId = useId();

  function handleRemove(cartItemId: string, name: string) {
    removeItem(cartItemId);
    setStatusMessage(`Removed "${name}" from your bag.`);
  }

  function handleClearCart() {
    clearCart();
    setStatusMessage("Cleared all items from your bag.");
  }

  return (
    <div className="mx-auto w-full max-w-content px-5 pb-20 pt-8 md:px-10 md:pb-24 md:pt-12 lg:px-12 xl:px-16">
      {/* Editorial Header */}
      <header className="flex flex-col gap-4 border-b border-border-subtle pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1
            id={headingId}
            className="font-display text-[clamp(2.6rem,6vw,4.75rem)] font-normal leading-[0.92] tracking-[-0.03em] text-eggplant"
          >
            Your <em className="italic text-raspberry-deep">Bag.</em>
          </h1>
          <p className="mt-2.5 text-[13px] font-medium text-ink-muted tabular-nums">
            {isHydrated
              ? `${itemCount} ${itemCount === 1 ? "item" : "items"}`
              : "Loading bag…"}
          </p>
        </div>

        <Link
          href="/catalogue"
          className="inline-flex w-fit items-center rounded-full border border-eggplant/35 px-5 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-eggplant transition-colors duration-150 hover:border-eggplant hover:bg-eggplant hover:text-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-eggplant"
        >
          Continue Shopping
        </Link>
      </header>

      {/* Polite Status Announcement */}
      {statusMessage && (
        <div
          role="status"
          aria-live="polite"
          className="mt-5 flex items-center justify-between gap-4 border-b border-border-subtle bg-butter/40 px-4 py-2.5 text-[12px] font-medium text-eggplant"
        >
          <span>{statusMessage}</span>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="text-[10px] font-semibold uppercase tracking-[0.14em] underline underline-offset-4 hover:text-raspberry-deep"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Hydration Skeleton (prevents flash of empty state before localStorage sync) */}
      {!isHydrated ? (
        <div
          role="status"
          aria-live="polite"
          className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12"
        >
          <span className="sr-only">Loading your shopping bag…</span>
          <div className="space-y-6 lg:col-span-8">
            <div className="flex gap-5 border-b border-border-subtle pb-6">
              <div className="aspect-[3/4] w-24 shrink-0 animate-pulse rounded-card bg-butter/45" />
              <div className="flex-1 space-y-2.5 py-1">
                <div className="h-3 w-24 animate-pulse rounded-sm bg-butter/45" />
                <div className="h-5 w-2/3 animate-pulse rounded-sm bg-butter/50" />
                <div className="h-4 w-28 animate-pulse rounded-sm bg-butter/40" />
              </div>
            </div>
          </div>
          <div className="h-48 animate-pulse rounded-card bg-butter/30 lg:col-span-4" />
        </div>
      ) : cartItems.length === 0 ? (
        /* Empty Bag State */
        <section
          aria-label="Empty shopping bag"
          className="mx-auto flex max-w-[46ch] flex-col items-center py-20 text-center md:py-28"
        >
          <h2 className="font-display text-[clamp(2.25rem,5vw,3.5rem)] font-normal italic leading-[0.98] tracking-[-0.025em] text-eggplant">
            Your bag is waiting.
          </h2>
          <p className="mt-4 text-[14px] leading-[1.6] text-ink-muted">
            Discover new silhouettes and add pieces to start building your
            StyleLab edit.
          </p>
          <Link
            href="/catalogue"
            className="mt-8 inline-flex min-h-[50px] items-center justify-center rounded-full bg-raspberry px-8 py-3 text-[12px] font-bold uppercase tracking-[0.14em] text-white transition-colors duration-200 hover:bg-eggplant hover:text-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-eggplant"
          >
            Shop Now
          </Link>
        </section>
      ) : (
        /* Populated Two-Column Editorial Bag */
        <div className="mt-8 grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-start lg:gap-14">
          {/* Cart Items List */}
          <section
            aria-label="Shopping bag items"
            className="lg:col-span-8"
          >
            <ul className="divide-y divide-border-subtle border-b border-border-subtle">
              {cartItems.map((item) => {
                const lineTotal = item.unitPriceInr * item.quantity;
                const variantParts = [
                  item.selectedColour ? `Colour: ${item.selectedColour}` : null,
                  item.selectedSize ? `Size: ${item.selectedSize}` : null,
                ].filter(Boolean);

                return (
                  <li
                    key={item.cartItemId}
                    className="flex gap-4 py-6 first:pt-2 sm:gap-6"
                  >
                    {/* Thumbnail */}
                    <Link
                      href={`/products/${item.slug}`}
                      aria-label={`View ${item.name}`}
                      className="relative aspect-[3/4] w-20 shrink-0 overflow-hidden rounded-card bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-eggplant sm:w-28"
                    >
                      {item.image ? (
                        <Image
                          src={item.image.src}
                          alt={item.image.alt || item.name}
                          fill
                          sizes="(max-width: 639px) 80px, 112px"
                          className="object-cover object-top"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-butter/40 px-2 text-center">
                          <span className="text-[9px] font-semibold uppercase tracking-[0.12em] text-eggplant">
                            StyleLab
                          </span>
                        </div>
                      )}
                    </Link>

                    {/* Line Details & Controls */}
                    <div className="flex min-w-0 flex-1 flex-col justify-between gap-4">
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
                        <div className="min-w-0">
                          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-raspberry-deep">
                            {item.brand}
                          </p>
                          <Link
                            href={`/products/${item.slug}`}
                            className="mt-0.5 block text-[15px] font-semibold leading-snug text-espresso transition-colors hover:text-eggplant hover:underline underline-offset-4 sm:text-[16px]"
                          >
                            {item.name}
                          </Link>

                          {variantParts.length > 0 && (
                            <p className="mt-1 text-[12px] text-ink-muted">
                              {variantParts.join(" · ")}
                            </p>
                          )}

                          <p className="mt-1 text-[12px] font-medium text-ink-muted tabular-nums">
                            {formatInr(item.unitPriceInr)} each
                          </p>
                        </div>

                        <p className="text-[16px] font-bold text-eggplant tabular-nums sm:text-right sm:text-[17px]">
                          {formatInr(lineTotal)}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3">
                        {/* Pill-shaped Quantity Controls */}
                        <div
                          role="group"
                          aria-label={`Quantity for ${item.name}`}
                          className="inline-flex items-center rounded-full border border-border-strong bg-surface p-0.5"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(item.cartItemId, item.quantity - 1)
                            }
                            disabled={item.quantity <= 1}
                            aria-label={`Decrease quantity for ${item.name}`}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-eggplant transition-colors hover:bg-butter/60 disabled:cursor-not-allowed disabled:text-ink-muted/45 disabled:hover:bg-transparent focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-eggplant"
                          >
                            <MinusIcon />
                          </button>
                          <span
                            aria-live="polite"
                            className="min-w-[28px] text-center text-[13px] font-bold text-espresso tabular-nums"
                          >
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(item.cartItemId, item.quantity + 1)
                            }
                            aria-label={`Increase quantity for ${item.name}`}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-eggplant transition-colors hover:bg-butter/60 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-eggplant"
                          >
                            <PlusIcon />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleRemove(item.cartItemId, item.name)}
                          aria-label={`Remove ${item.name} from bag`}
                          className="inline-flex min-h-[36px] items-center rounded-full border border-border-subtle px-3.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted transition-colors hover:border-raspberry hover:text-raspberry-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-eggplant"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="mt-5 flex items-center justify-between gap-4">
              <p className="text-[11px] text-ink-muted">
                Saved locally in this browser — not synced to an account.
              </p>
              <button
                type="button"
                onClick={handleClearCart}
                className="shrink-0 text-[11px] font-semibold uppercase tracking-[0.12em] text-raspberry-deep underline underline-offset-4 transition-colors hover:text-eggplant"
              >
                Clear Bag
              </button>
            </div>
          </section>

          {/* Order Summary */}
          <aside
            aria-labelledby={summaryHeadingId}
            className="border-t border-border-subtle pt-6 lg:sticky lg:top-[84px] lg:col-span-4 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-2"
          >
            <h2
              id={summaryHeadingId}
              className="text-[11px] font-bold uppercase tracking-[0.18em] text-eggplant"
            >
              Order Summary
            </h2>

            <dl className="mt-5 space-y-3 border-b border-border-subtle pb-5 text-[14px]">
              <div className="flex items-baseline justify-between gap-4">
                <dt className="text-ink-muted">
                  Subtotal ({itemCount} {itemCount === 1 ? "item" : "items"})
                </dt>
                <dd className="font-semibold text-espresso tabular-nums">
                  {formatInr(subtotal)}
                </dd>
              </div>
            </dl>

            <div className="mt-5 flex items-baseline justify-between gap-4">
              <p className="text-[13px] font-bold uppercase tracking-[0.12em] text-eggplant">
                Total
              </p>
              <p className="text-[clamp(1.6rem,2.8vw,2rem)] font-bold leading-none text-eggplant tabular-nums">
                {formatInr(subtotal)}
              </p>
            </div>

            <button
              type="button"
              disabled
              aria-describedby="checkout-unavailable-note"
              className="mt-7 inline-flex min-h-[52px] w-full cursor-not-allowed items-center justify-center rounded-full bg-border-subtle px-7 py-3.5 text-[12px] font-bold uppercase tracking-[0.14em] text-ink-muted"
            >
              Checkout Unavailable
            </button>

            <p
              id="checkout-unavailable-note"
              className="mt-3 text-[11px] leading-[1.55] text-ink-muted"
            >
              Frontend prototype — checkout, taxes, delivery fees, and payments
              are not connected yet. Sample prices only.
            </p>
          </aside>
        </div>
      )}
    </div>
  );
}
