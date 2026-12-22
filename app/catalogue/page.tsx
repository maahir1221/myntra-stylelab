import type { Metadata } from "next";
import { Suspense } from "react";
import { CataloguePage } from "@/components/catalogue/CataloguePage";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { ProductGrid } from "@/components/product/ProductGrid";
import { getCatalogueProducts } from "@/lib/data/products";

export const metadata: Metadata = {
  title: "Catalogue — Myntra StyleLab",
  description:
    "Browse the Myntra StyleLab fashion catalogue with search, category, size, colour, fit, and price filters.",
};

function CatalogueFallback() {
  return (
    <div className="w-full">
      <div className="surface-grainy-hero border-b border-border-subtle">
        <div className="relative z-10 mx-auto w-full max-w-content px-5 pb-10 pt-8 md:px-10 md:pb-12 md:pt-12 lg:px-12 lg:pb-14 lg:pt-14 xl:px-16">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-raspberry-deep md:text-[11px]">
            New Season / Style Edit
          </p>
          <h1 className="mt-2 font-display text-[clamp(2.5rem,6.5vw,5rem)] font-normal leading-[0.94] tracking-[-0.03em] text-eggplant">
            Find your next{" "}
            <em className="italic text-raspberry-deep">favourite.</em>
          </h1>
        </div>
      </div>

      <div className="mx-auto w-full max-w-content px-5 py-10 md:px-10 lg:px-12 xl:px-16">
        <ProductGrid products={[]} isLoading skeletonCount={6} columns={3} />
      </div>
    </div>
  );
}

export default async function CatalogueRoute() {
  const { items, facets } = await getCatalogueProducts();

  return (
    <div className="flex min-h-svh flex-col bg-canvas text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-5 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-eggplant focus:px-5 focus:py-2.5 focus:text-[11px] focus:font-semibold focus:uppercase focus:tracking-[0.14em] focus:text-butter focus-visible:outline-raspberry"
      >
        Skip to content
      </a>

      <SiteHeader />

      <main id="main-content" className="flex-1">
        <Suspense fallback={<CatalogueFallback />}>
          <CataloguePage initialProducts={items} facets={facets} />
        </Suspense>
      </main>

      <footer className="surface-grainy-eggplant w-full text-cream">
        <div className="relative z-10 mx-auto flex w-full max-w-content flex-col gap-4 px-5 py-10 md:flex-row md:items-center md:justify-between md:px-10 lg:px-12 xl:px-16">
          <div className="flex items-baseline gap-3">
            <span className="font-poster text-[20px] uppercase tracking-[-0.03em] text-butter">
              Style<span className="text-rose">Lab</span>
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-rose">
              Myntra Editorial Catalogue
            </span>
          </div>
          <p className="text-[11px] text-cream/80">
            Sample mock catalogue — no live inventory or backend persistence
            connected yet.
          </p>
        </div>
      </footer>
    </div>
  );
}
