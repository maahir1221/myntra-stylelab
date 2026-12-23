"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  fetchOrders,
  isUuid,
  submitFitFeedback,
} from "@/lib/gemini/api-client";
import {
  getDemoOrderRecords,
  markDemoFeedbackSubmitted,
  type DemoOrderRecord,
} from "@/lib/gemini/client-store";
import { formatPaise } from "@/lib/money";

export default function OrdersPage() {
  const [orders, setOrders] = useState<DemoOrderRecord[]>([]);
  const [liveMode, setLiveMode] = useState(false);
  const [ready, setReady] = useState(false);
  const [feedbackNotice, setFeedbackNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchOrders(1, 20).then((res) => {
      if (!active) return;
      if (res.ok) {
        setLiveMode(true);
        setOrders(
          res.data.items.map((o) => ({
            id: o.id,
            orderNumber: o.orderNumber,
            status: o.status,
            subtotalPaise: o.subtotalPaise,
            shippingPaise: o.shippingPaise,
            totalPaise: o.totalPaise,
            shippingName: o.shippingName,
            placedAt: o.placedAt,
            items: o.items.map((i) => ({
              id: i.id,
              productId: i.productId,
              title: i.title,
              brand: i.brand,
              imageUrl: i.imageUrl,
              sizeLabel: i.sizeLabel,
              unitPricePaise: i.unitPricePaise,
              quantity: i.quantity,
              lineTotalPaise: i.lineTotalPaise,
              feedbackSubmitted: i.feedbackSubmitted,
            })),
          }))
        );
      } else {
        setOrders(getDemoOrderRecords());
      }
      setReady(true);
    });
    return () => {
      active = false;
    };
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
                        onClick={async () => {
                          if (liveMode && isUuid(item.id)) {
                            const res = await submitFitFeedback({
                              orderItemId: item.id,
                              orderId: order.id,
                              fitRating: "perfect",
                              isReturnRequested: false,
                              returnReason: "none",
                            });
                            if (res.ok) {
                              setOrders((prev) =>
                                prev.map((o) =>
                                  o.id === order.id
                                    ? {
                                        ...o,
                                        items: o.items.map((i) =>
                                          i.id === item.id
                                            ? { ...i, feedbackSubmitted: true }
                                            : i
                                        ),
                                      }
                                    : o
                                )
                              );
                              setFeedbackNotice(`Fit feedback saved for "${item.title}".`);
                              return;
                            }
                          }
                          setOrders(markDemoFeedbackSubmitted(order.id, item.id));
                          setFeedbackNotice(
                            `Demo fit feedback recorded for "${item.title}".`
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
