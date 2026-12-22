"use client";

import { useState } from "react";
import { ProductGrid } from "@/components/product/ProductGrid";
import type { Product } from "@/types/product";

export interface RelatedProductsSectionProps {
  products: readonly Product[];
}

export function RelatedProductsSection({
  products,
}: RelatedProductsSectionProps) {
  const [wishlistedIds, setWishlistedIds] = useState<string[]>([]);

  if (products.length === 0) return null;

  function handleToggleWishlist(productId: string) {
    setWishlistedIds((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId],
    );
  }

  return (
    <section
      aria-labelledby="related-heading"
      className="w-full border-t border-border-subtle bg-cream"
    >
      <div className="mx-auto w-full max-w-content px-5 py-14 md:px-10 md:py-20 lg:px-12 xl:px-16">
        <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-raspberry-deep">
              Curated Pairing
            </p>
            <h2
              id="related-heading"
              className="mt-1 font-display text-[clamp(2rem,4vw,3.1rem)] font-normal leading-[0.98] tracking-[-0.025em] text-eggplant"
            >
              You may also <em className="italic text-raspberry-deep">like.</em>
            </h2>
          </div>
          <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-ink-muted">
            Sample recommendations
          </p>
        </div>

        <ProductGrid
          products={products}
          wishlistedIds={wishlistedIds}
          onToggleWishlist={handleToggleWishlist}
          getProductHref={(item) => `/products/${item.slug}`}
          columns={4}
          ariaLabel="Related products"
        />
      </div>
    </section>
  );
}
