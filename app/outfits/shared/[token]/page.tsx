"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { fetchSharedOutfit } from "@/lib/gemini/api-client";
import { formatPaise } from "@/lib/money";
import type { SharedOutfitDTO } from "@/types/domain";

function SharedContent({ params }: { params: Promise<{ token: string }> }) {
  const [token, setToken] = useState<string>("");
  const [outfit, setOutfit] = useState<SharedOutfitDTO | null>(null);

  useEffect(() => {
    let active = true;
    params.then(({ token: resolved }) => {
      if (!active) return;
      setToken(resolved);
      fetchSharedOutfit(resolved).then((res) => {
        if (active && res.ok) setOutfit(res.data.outfit);
      });
    });
    return () => {
      active = false;
    };
  }, [params]);

  if (outfit) {
    return (
      <div className="mx-auto max-w-3xl space-y-6 rounded-3xl border border-black/10 bg-white p-8">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-myntra">
              Shared Outfit
            </p>
            <h1 className="mt-1 font-serif text-3xl text-obsidian">{outfit.title}</h1>
          </div>
          <span className="text-lg font-semibold text-myntra">
            {formatPaise(outfit.totalPricePaise)}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {outfit.items.map((item) => (
            <div key={item.id} className="overflow-hidden rounded-2xl bg-stonebg">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.product.imageUrl}
                alt={item.product.title}
                className="aspect-[3/4] w-full object-cover"
              />
              <p className="truncate px-2 py-2 text-xs font-medium text-obsidian">
                {item.product.title}
              </p>
            </div>
          ))}
        </div>
        <Link
          href="/studio"
          className="inline-block rounded-full bg-obsidian px-6 py-2.5 text-xs font-semibold text-white hover:bg-myntra"
        >
          Open Outfit Builder
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-black/10 bg-white p-10 text-center">
      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-myntra">
        Shared Outfit Link
      </p>
      <h1 className="mt-2 font-serif text-3xl text-obsidian">
        Look Token: {token || "..."}
      </h1>
      <p className="mt-3 text-xs text-warmgray">
        This shared look link is ready to preview.
      </p>
      <Link
        href="/studio"
        className="mt-6 inline-block rounded-full bg-obsidian px-6 py-2.5 text-xs font-semibold text-white hover:bg-myntra"
      >
        Open Outfit Builder
      </Link>
    </div>
  );
}

export default function SharedOutfitPage(props: PageProps<"/outfits/shared/[token]">) {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-3xl bg-white/70" />}>
      <SharedContent params={props.params} />
    </Suspense>
  );
}
