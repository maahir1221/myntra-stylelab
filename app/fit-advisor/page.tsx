import type { Metadata } from "next";
import { Suspense } from "react";
import { FitAdvisorPage } from "@/components/fit/FitAdvisorPage";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { getCatalogueProducts } from "@/lib/data/products";

export const metadata: Metadata = {
  title: "Fit Advisor — Myntra StyleLab",
  description:
    "Compare your measurements locally against available size charts for an explainable, privacy-first size estimate.",
};

function FitAdvisorFallback() {
  return (
    <div className="mx-auto w-full max-w-content px-5 py-16 md:px-10 lg:px-12 xl:px-16">
      <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-raspberry-deep">
        StyleLab Size Confidence
      </p>
      <p className="mt-3 font-display text-[clamp(2.5rem,5vw,4rem)] leading-none text-eggplant">
        Loading Fit Advisor…
      </p>
    </div>
  );
}

export default async function FitAdvisorRoute() {
  const result = await getCatalogueProducts();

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
        <Suspense fallback={<FitAdvisorFallback />}>
          <FitAdvisorPage products={result.items} />
        </Suspense>
      </main>

      <footer className="surface-grainy-eggplant w-full text-cream">
        <div className="relative z-10 mx-auto flex w-full max-w-content flex-col gap-4 px-5 py-10 md:flex-row md:items-center md:justify-between md:px-10 lg:px-12 xl:px-16">
          <div className="flex items-baseline gap-3">
            <span className="font-poster text-[20px] uppercase tracking-[-0.03em] text-butter">
              Style<span className="text-rose">Lab</span>
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-rose">
              Size Confidence Preview
            </span>
          </div>
          <p className="text-[11px] text-cream/80">
            Measurements stay on this device. Illustrative sample charts are not
            official Myntra or brand sizing guides.
          </p>
        </div>
      </footer>
    </div>
  );
}
