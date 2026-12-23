"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  createDemoOrderFromCart,
  getDemoCartItems,
  removeDemoCartEntry,
  updateDemoCartQty,
  type DemoCartEntry,
} from "@/lib/gemini/client-store";
import { formatPaise } from "@/lib/money";

export default function CartPage() {
  const [items, setItems] = useState<DemoCartEntry[]>([]);
  const [ready, setReady] = useState(false);
  const [name, setName] = useState("");
  const [confirmed, setConfirmed] = useState<string | null>(null);

  useEffect(() => {
    Promise.resolve().then(() => {
      setItems(getDemoCartItems());
      setReady(true);
    });
  }, []);

  const subtotalPaise = items.reduce((s, i) => s + i.lineTotalPaise, 0);
  const shippingPaise = subtotalPaise === 0 ? 0 : subtotalPaise >= 99900 ? 0 : 4900;
  const totalPaise = subtotalPaise + shippingPaise;

  const handleCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;
    const order = createDemoOrderFromCart(
      items,
      name,
      subtotalPaise,
      shippingPaise,
      totalPaise
    );
    setItems([]);
    setConfirmed(order.orderNumber);
  };

  if (!ready) {
    return <div className="h-64 animate-pulse rounded-3xl bg-white/70" />;
  }

  return (
    <div className="space-y-8">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-myntra">
          Bag &amp; Mock Checkout
        </p>
        <h1 className="mt-1 font-serif text-4xl font-medium text-obsidian">
          Your Shopping Bag
        </h1>
      </div>

      {confirmed && (
        <div className="rounded-3xl border border-myntra/30 bg-white p-8 text-center shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-myntra">
            Demo Order Confirmed
          </p>
          <h2 className="mt-2 font-serif text-3xl text-obsidian">{confirmed}</h2>
          <p className="mt-2 text-xs text-warmgray">
            Mock order saved locally in your browser (connect Supabase Auth for live <code className="text-obsidian">POST /api/orders</code>).
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link href="/orders" className="rounded-full bg-obsidian px-6 py-2.5 text-xs font-semibold text-white hover:bg-myntra">
              View Orders &amp; Feedback
            </Link>
            <Link href="/shop" className="rounded-full border border-black/15 px-6 py-2.5 text-xs font-semibold text-obsidian">
              Continue Shopping
            </Link>
          </div>
        </div>
      )}

      {items.length === 0 && !confirmed ? (
        <div className="rounded-3xl border border-black/10 bg-white p-14 text-center">
          <p className="font-serif text-2xl text-obsidian">Your bag is empty</p>
          <p className="mt-1 text-xs text-warmgray">
            Add garments from the Catalogue or Outfit Builder Studio.
          </p>
          <Link href="/shop" className="mt-6 inline-block rounded-full bg-obsidian px-7 py-3 text-xs font-semibold text-white hover:bg-myntra">
            Explore Catalogue
          </Link>
        </div>
      ) : items.length > 0 ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            {items.map((item) => (
              <article key={item.id} className="flex items-center gap-4 rounded-3xl border border-black/10 bg-white p-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.imageUrl} alt={item.title} className="h-24 w-20 rounded-2xl bg-stonebg object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-warmgray">{item.brand}</p>
                  <p className="truncate font-serif text-lg text-obsidian">{item.title}</p>
                  <p className="text-xs text-warmgray">Size {item.sizeLabel} · {formatPaise(item.unitPricePaise)}</p>
                  <div className="mt-3 flex items-center gap-3">
                    <div className="inline-flex items-center rounded-full border border-black/15 bg-stonebg/50">
                      <button type="button" onClick={() => setItems(updateDemoCartQty(item.id, item.quantity - 1))} className="h-7 w-7 text-sm font-semibold">−</button>
                      <span className="min-w-[1.8rem] text-center text-xs font-semibold">{item.quantity}</span>
                      <button type="button" onClick={() => setItems(updateDemoCartQty(item.id, item.quantity + 1))} className="h-7 w-7 text-sm font-semibold">+</button>
                    </div>
                    <button type="button" onClick={() => setItems(removeDemoCartEntry(item.id))} className="text-xs text-warmgray underline hover:text-myntra">
                      Remove
                    </button>
                  </div>
                </div>
                <span className="text-sm font-semibold text-obsidian">{formatPaise(item.lineTotalPaise)}</span>
              </article>
            ))}
          </div>

          <aside className="lg:col-span-4">
            <form onSubmit={handleCheckout} className="sticky top-24 space-y-4 rounded-3xl border border-black/10 bg-white p-6 shadow-sm">
              <h2 className="font-serif text-2xl text-obsidian">Order Summary</h2>
              <dl className="space-y-2 border-b border-black/10 pb-4 text-sm">
                <div className="flex justify-between text-warmgray"><dt>Subtotal</dt><dd>{formatPaise(subtotalPaise)}</dd></div>
                <div className="flex justify-between text-warmgray"><dt>Shipping</dt><dd>{shippingPaise === 0 ? "FREE" : formatPaise(shippingPaise)}</dd></div>
                <div className="flex justify-between pt-2 text-base font-semibold text-obsidian"><dt>Total</dt><dd>{formatPaise(totalPaise)}</dd></div>
              </dl>
              <label className="block text-xs font-semibold text-obsidian">
                Recipient Name
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Aarav Sharma"
                  className="mt-1 w-full rounded-xl border border-black/15 bg-stonebg/50 px-3 py-2 text-sm font-normal"
                />
              </label>
              <button type="submit" className="w-full rounded-full bg-myntra py-3 text-xs font-semibold uppercase tracking-wider text-white hover:bg-myntraDark">
                Place Mock Order · {formatPaise(totalPaise)}
              </button>
              <p className="text-center text-[11px] text-warmgray">No payment card collected · Demo checkout</p>
            </form>
          </aside>
        </div>
      ) : null}
    </div>
  );
}
