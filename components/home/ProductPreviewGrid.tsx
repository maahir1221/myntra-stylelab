"use client";

import Image from "next/image";
import { useId, useLayoutEffect, useState } from "react";
import {
  MOCK_PREVIEW_PRODUCTS,
  type MockProductAsset,
} from "@/lib/constants/assets";
import { PillArrow } from "@/components/ui/PillButton";

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

function HeartIcon({ filled }: { filled: boolean }) {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 20.4l-1.2-1.1C5.4 14.5 2.5 11.9 2.5 8.5 2.5 5.8 4.6 3.7 7.2 3.7c1.7 0 3.4.9 4.8 2.4 1.4-1.5 3.1-2.4 4.8-2.4 2.6 0 4.7 2.1 4.7 4.8 0 3.4-2.9 6-8.3 10.8L12 20.4z" />
    </svg>
  );
}

export function ProductPreviewGrid() {
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [previewNotice, setPreviewNotice] = useState<string | null>(null);
  const headingId = useId();

  useLayoutEffect(() => {
    return () => setPreviewNotice(null);
  }, []);

  function toggleWishlist(product: MockProductAsset) {
    setWishlistIds((prev) => {
      const exists = prev.includes(product.id);
      setPreviewNotice(
        exists
          ? `Removed "${product.name}" from session preview wishlist.`
          : `Saved "${product.name}" to session preview wishlist (not yet persisted to backend).`,
      );
      return exists
        ? prev.filter((id) => id !== product.id)
        : [...prev, product.id];
    });
  }

  function openQuickViewNotice(product: MockProductAsset) {
    setPreviewNotice(
      `Quick-view Spotlight for "${product.name}" (sample mock item) arrives in the next phase.`,
    );
  }

  return (
    <section
      id="curated-edit"
      aria-labelledby={headingId}
      className="w-full bg-cream text-espresso"
    >
      <div className="mx-auto w-full max-w-content px-5 py-14 md:px-10 md:py-20 lg:px-12 lg:py-24 xl:px-16">
        {/* Section Heading + Honest Sample-Data Label */}
        <div className="flex flex-col gap-4 border-b border-border-subtle pb-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-raspberry-deep">
              Curated Preview · Mock Data
            </p>
            <h2
              id={headingId}
              className="mt-2 font-display text-[clamp(2.4rem,5vw,4rem)] font-normal leading-[0.95] tracking-[-0.025em] text-eggplant"
            >
              Ready to <em className="italic text-raspberry-deep">wear.</em>
            </h2>
          </div>

          <p className="max-w-[38ch] text-[13px] leading-[1.55] text-ink-muted md:text-right">
            Representative mock items demonstrating the storefront grid layout.
            Prices, stock, and sizes are sample placeholders.
          </p>
        </div>

        {/* Inline Feedback Bar for Wishlist / Quick-View Actions */}
        {previewNotice && (
          <div
            role="status"
            aria-live="polite"
            className="mt-5 flex items-center justify-between gap-4 rounded-card bg-butter/55 px-4 py-3 text-espresso"
          >
            <p className="text-[12px] font-medium leading-snug text-eggplant">
              {previewNotice}
            </p>
            <button
              type="button"
              onClick={() => setPreviewNotice(null)}
              className="shrink-0 rounded-full border border-eggplant/30 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-eggplant transition-colors duration-200 hover:bg-eggplant hover:text-butter focus-visible:outline-eggplant"
            >
              Close
            </button>
          </div>
        )}

        {/* Clean 4-Column Desktop / 2-Column Mobile Product Grid (NO grain over photography) */}
        <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 md:mt-10 md:gap-x-6 lg:grid-cols-4 lg:gap-x-6 xl:gap-x-7">
          {MOCK_PREVIEW_PRODUCTS.map((product) => {
            const isSaved = wishlistIds.includes(product.id);
            return (
              <article key={product.id} className="group/prod flex flex-col">
                <div className="relative aspect-[3/4] w-full overflow-hidden rounded-card bg-surface">
                  <Image
                    src={product.src}
                    alt={product.alt}
                    fill
                    sizes="(max-width: 1023px) calc(50vw - 28px), 23vw"
                    className={`object-cover ${product.objectPositionClass} transition-transform duration-500 ease-out group-hover/prod:scale-[1.03]`}
                  />

                  {/* Accessible Wishlist Toggle */}
                  <button
                    type="button"
                    onClick={() => toggleWishlist(product)}
                    aria-pressed={isSaved}
                    aria-label={
                      isSaved
                        ? `Remove ${product.name} from wishlist`
                        : `Add ${product.name} to wishlist`
                    }
                    className={`absolute right-2.5 top-2.5 inline-flex h-10 w-10 items-center justify-center rounded-full border transition-colors duration-200 focus-visible:outline-eggplant ${
                      isSaved
                        ? "border-raspberry bg-raspberry text-white"
                        : "border-espresso/10 bg-cream/95 text-eggplant hover:border-raspberry hover:text-raspberry-deep"
                    }`}
                  >
                    <HeartIcon filled={isSaved} />
                  </button>

                  {/* Restrained Quick-View Affordance */}
                  <button
                    type="button"
                    onClick={() => openQuickViewNotice(product)}
                    className="absolute inset-x-2.5 bottom-2.5 inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full bg-cream/95 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-eggplant opacity-100 transition-colors duration-200 hover:bg-eggplant hover:text-butter focus-visible:outline-eggplant lg:opacity-0 lg:group-hover/prod:opacity-100 lg:focus-visible:opacity-100"
                  >
                    <span>Quick View</span>
                    <PillArrow className="h-3 w-3" />
                  </button>
                </div>

                {/* Unboxed Clean Product Metadata */}
                <div className="mt-3.5 flex flex-1 flex-col">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                    {product.category}
                  </p>
                  <h3 className="mt-1 text-[14px] font-semibold leading-snug text-espresso">
                    {product.name}
                  </h3>
                  <div className="mt-1.5 flex items-baseline justify-between gap-2">
                    <p className="text-[14px] font-bold text-eggplant tabular-nums">
                      {inrFormatter.format(product.priceInr)}
                    </p>
                    <span className="text-[10px] font-medium uppercase tracking-[0.1em] text-ink-muted">
                      Sample
                    </span>
                  </div>
                  <p className="mt-2 border-t border-border-subtle pt-2 text-[11px] tracking-[0.06em] text-ink-muted">
                    Sizes: {product.sizes.join(" · ")}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
