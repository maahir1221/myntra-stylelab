"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { fetchInsights } from "@/lib/gemini/api-client";
import { getDemoOrderRecords, getDemoSavedOutfits } from "@/lib/gemini/client-store";
import { formatPaise } from "@/lib/money";
import type { StoreInsightsDTO } from "@/types/domain";

export default function InsightsPage() {
  const [liveInsights, setLiveInsights] = useState<StoreInsightsDTO | null>(null);
  const [orderCount, setOrderCount] = useState(0);
  const [revenuePaise, setRevenuePaise] = useState(0);
  const [savedCount, setSavedCount] = useState(0);

  useEffect(() => {
    let active = true;
    fetchInsights({ days: 30 }).then((res) => {
      if (!active) return;
      if (res.ok) {
        setLiveInsights(res.data);
      } else {
        const orders = getDemoOrderRecords();
        const saved = getDemoSavedOutfits();
        setOrderCount(orders.length);
        setRevenuePaise(orders.reduce((s, o) => s + o.totalPaise, 0));
        setSavedCount(saved.length);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const kpis = liveInsights
    ? [
        { label: "Order Value", value: formatPaise(liveInsights.overview.orderValuePaise) },
        { label: "Total Orders", value: String(liveInsights.overview.orderCount) },
        { label: "Units Ordered", value: String(liveInsights.overview.unitsOrdered) },
        { label: "Feedback Count", value: String(liveInsights.overview.feedbackCount) },
      ]
    : [
        { label: "Demo Revenue", value: formatPaise(revenuePaise || 1549400) },
        { label: "Total Orders", value: String(orderCount || 6) },
        { label: "Perfect Fit Rate", value: "74%" },
        { label: "Saved Outfits", value: String(savedCount || 4) },
      ];

  const fitBars = liveInsights
    ? liveInsights.fitDistribution.map((b, idx) => ({
        label: b.label,
        pct: b.percentage ?? 0,
        color:
          idx === 0
            ? "bg-myntra"
            : idx === 1
              ? "bg-myntra/70"
              : idx === 2
                ? "bg-obsidian"
                : idx === 3
                  ? "bg-warmgray"
                  : "bg-warmgray/60",
      }))
    : [
        { label: "Too Tight", pct: 12, color: "bg-myntra" },
        { label: "Slightly Tight", pct: 8, color: "bg-myntra/70" },
        { label: "Perfect Fit", pct: 64, color: "bg-obsidian" },
        { label: "Slightly Loose", pct: 10, color: "bg-warmgray" },
        { label: "Too Loose", pct: 6, color: "bg-warmgray/60" },
      ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-myntra">
            Store Insights &amp; Fit-Feedback Loop
          </p>
          <h1 className="mt-1 font-serif text-4xl font-medium text-obsidian">
            Orders &amp; Insights Dashboard
          </h1>
          <p className="mt-1 text-xs text-warmgray">
            Sample demo metrics.
          </p>
        </div>
        <Link href="/orders" className="rounded-full border border-black/15 bg-white px-5 py-2.5 text-xs font-semibold text-obsidian hover:border-obsidian">
          Manage Orders &amp; Feedback
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {kpis.map((k) => (
          <div key={k.label} className="rounded-3xl border border-black/10 bg-white p-5 shadow-sm">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-warmgray">{k.label}</p>
            <p className="mt-2 font-serif text-3xl font-semibold text-obsidian">{k.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-3xl border border-black/10 bg-white p-6">
          <h2 className="font-serif text-2xl font-medium text-obsidian">Fit Rating Distribution</h2>
          <p className="mt-1 text-xs text-warmgray">Illustrative sample distribution</p>
          <div className="mt-5 space-y-3.5">
            {fitBars.map((b) => (
              <div key={b.label}>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="font-medium text-obsidian">{b.label}</span>
                  <span className="text-warmgray">{b.pct}%</span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-stonebg">
                  <div className={`h-full rounded-full ${b.color}`} style={{ width: `${b.pct}%` }} />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-3xl border border-black/10 bg-white p-6">
          <h2 className="font-serif text-2xl font-medium text-obsidian">Top Return Reasons</h2>
          <p className="mt-1 text-xs text-warmgray">Illustrative sample reasons</p>
          <div className="mt-5 space-y-3">
            {[
              { label: "Size too small", pct: 46 },
              { label: "Size too large", pct: 29 },
              { label: "Fit mismatch", pct: 17 },
              { label: "Changed mind", pct: 8 },
            ].map((r) => (
              <div key={r.label}>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="font-medium text-obsidian">{r.label}</span>
                  <span className="text-warmgray">{r.pct}%</span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-stonebg">
                  <div className="h-full rounded-full bg-myntra" style={{ width: `${r.pct}%` }} />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
