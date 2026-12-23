"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { fetchOutfits } from "@/lib/gemini/api-client";
import { getDemoSavedOutfits, type DemoSavedOutfit } from "@/lib/gemini/client-store";
import { formatPaise } from "@/lib/money";

export default function SavedOutfitsPage() {
  const [outfits, setOutfits] = useState<DemoSavedOutfit[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    fetchOutfits(1, 20).then((res) => {
      if (!active) return;
      if (res.ok) {
        setOutfits(
          res.data.items.map((o) => ({
            id: o.id,
            title: o.title,
            occasion: o.occasion ?? "casual",
            shareToken: o.shareToken ?? o.id,
            totalPricePaise: o.totalPricePaise,
            createdAt: o.createdAt,
            items: o.items.map((i) => ({
              slot: i.slot,
              productId: i.product.id,
              title: i.product.title,
              brand: i.product.brand,
              image: i.product.imageUrl,
              pricePaise: i.effectivePricePaise,
            })),
          }))
        );
      } else {
        setOutfits(getDemoSavedOutfits());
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
            Saved Looks
          </p>
          <h1 className="mt-1 font-serif text-4xl font-medium text-obsidian">
            Saved Outfits
          </h1>
        </div>
        <Link href="/studio" className="rounded-full bg-obsidian px-5 py-2.5 text-xs font-semibold text-white hover:bg-myntra">
          + Build New Look
        </Link>
      </div>

      {outfits.length === 0 ? (
        <div className="rounded-3xl border border-black/10 bg-white p-14 text-center">
          <p className="font-serif text-2xl text-obsidian">No saved outfits yet</p>
          <p className="mt-1 text-xs text-warmgray">
            Save a complete outfit inside the Outfit Builder Studio to see it here.
          </p>
          <Link href="/studio" className="mt-6 inline-block rounded-full bg-obsidian px-7 py-3 text-xs font-semibold text-white hover:bg-myntra">
            Open Outfit Builder
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {outfits.map((outfit) => (
            <article key={outfit.id} className="rounded-3xl border border-black/10 bg-white p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="rounded-full bg-stonebg px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-obsidian">
                    {outfit.occasion}
                  </span>
                  <h2 className="mt-2 font-serif text-2xl font-medium text-obsidian">
                    {outfit.title}
                  </h2>
                </div>
                <span className="text-base font-semibold text-myntra">
                  {formatPaise(outfit.totalPricePaise)}
                </span>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2">
                {outfit.items.slice(0, 3).map((item) => (
                  <div key={item.productId} className="overflow-hidden rounded-2xl bg-stonebg">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.image} alt={item.title} className="aspect-[3/4] w-full object-cover" />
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
