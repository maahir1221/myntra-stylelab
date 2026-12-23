"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  getDemoOrderRecords,
  markDemoFeedbackSubmitted,
  type DemoOrderRecord,
} from "@/lib/gemini/client-store";
import { formatPaise } from "@/lib/money";

export default function OrdersPage() {
  const [orders, setOrders] = useState<DemoOrderRecord[]>([]);
  const [ready, setReady] = useState(false);
  const [feedbackNotice, setFeedbackNotice] = useState<string | null>(null);

  useEffect(() => {
    Promise.resolve().then(() => {
      setOrders(getDemoOrderRecords());
      setReady(true);
    });
  }, []);

  if (!ready) return <div className="h-64 animate-pulse rounded-3xl bg-white/70" />;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-myntra">
            Order History &amp; Fit Feedback
          </p>
          <h1 className="mt-1 font-serif text-4xl font-medium text-obsidian">
            Your Orders
          </h1>
        </div>
        <Link href="/insights" className="rounded-full bg-obsidian px-5 py-2.5 text-xs font-semibold text-white hover:bg-myntra">
          View Store Insights →
        </Link>
      </div>

      {feedbackNotice && (
        <div role="status" className="rounded-2xl border border-myntra/25 bg-[#fff2f6] px-4 py-3 text-xs text-obsidian">
          {feedbackNotice}
        </div>
      )}

      {orders.length === 0 ? (
        <div className="rounded-3xl border border-black/10 bg-white p-14 text-center">
          <p className="font-serif text-2xl text-obsidian">No orders yet</p>
          <p className="mt-1 text-xs text-warmgray">
            Place a mock order from your Bag to submit fit feedback.
          </p>
          <Link href="/shop" className="mt-6 inline-block rounded-full bg-obsidian px-7 py-3 text-xs font-semibold text-white hover:bg-myntra">
            Explore Catalogue
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <article key={order.id} className="rounded-3xl border border-black/10 bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/10 pb-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-warmgray">
                    Order {order.orderNumber}
                  </p>
                  <p className="text-xs text-warmgray">{order.shippingName}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="rounded-full bg-stonebg px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-obsidian">
                    {order.status}
                  </span>
                  <span className="text-base font-semibold text-obsidian">
                    {formatPaise(order.totalPaise)}
                  </span>
                </div>
              </div>
              <div className="mt-4 divide-y divide-black/10">
                {order.items.map((item) => (
                  <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div className="flex items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={item.imageUrl} alt={item.title} className="h-14 w-12 rounded-xl bg-stonebg object-cover" />
                      <div>
                        <p className="text-sm font-semibold text-obsidian">{item.title}</p>
                        <p className="text-xs text-warmgray">Size {item.sizeLabel} · Qty {item.quantity}</p>
                      </div>
                    </div>
                    {item.feedbackSubmitted ? (
                      <span className="rounded-full bg-stonebg px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-warmgray">
                        Feedback Submitted
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setOrders(markDemoFeedbackSubmitted(order.id, item.id));
                          setFeedbackNotice(
                            `Demo fit feedback recorded for "${item.title}" (live backend uses POST /api/feedback).`
                          );
                        }}
                        className="rounded-full border border-myntra px-4 py-1.5 text-xs font-semibold text-myntra hover:bg-myntra hover:text-white"
                      >
                        Rate Fit
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
