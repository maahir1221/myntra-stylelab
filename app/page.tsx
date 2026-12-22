import { CampaignSection } from "@/components/home/CampaignSection";
import { CategoryDiscovery } from "@/components/home/CategoryDiscovery";
import { FitConfidenceStrip } from "@/components/home/FitConfidenceStrip";
import { HeroSection } from "@/components/home/HeroSection";
import { ProductPreviewGrid } from "@/components/home/ProductPreviewGrid";
import { SiteHeader } from "@/components/layout/SiteHeader";

export default function Home() {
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
        <HeroSection />
        <CategoryDiscovery />
        <CampaignSection />
        <FitConfidenceStrip />
        <ProductPreviewGrid />
      </main>

      <footer className="surface-grainy-eggplant w-full text-cream">
        <div className="relative z-10 mx-auto flex w-full max-w-content flex-col gap-4 px-5 py-10 md:flex-row md:items-center md:justify-between md:px-10 lg:px-12 xl:px-16">
          <div className="flex items-baseline gap-3">
            <span className="font-poster text-[20px] uppercase tracking-[-0.03em] text-butter">
              Style<span className="text-rose">Lab</span>
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-rose">
              Myntra Editorial Preview
            </span>
          </div>
          <p className="text-[11px] text-cream/80">
            Butter · Raspberry · Eggplant Identity — Prototype storefront using
            sample mock product previews.
          </p>
        </div>
      </footer>
    </div>
  );
}
