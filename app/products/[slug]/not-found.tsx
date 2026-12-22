import Link from "next/link";
import { SiteHeader } from "@/components/layout/SiteHeader";

export default function ProductNotFound() {
  return (
    <div className="flex min-h-svh flex-col bg-canvas text-ink">
      <SiteHeader />

      <main className="surface-grainy-hero flex flex-1 items-center justify-center px-5 py-20">
        <div className="relative z-10 mx-auto max-w-[46ch] text-center">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-raspberry-deep">
            404 — Item Unavailable
          </p>
          <h1 className="mt-3 font-display text-[clamp(2.5rem,6vw,4.25rem)] font-normal italic leading-[0.96] tracking-[-0.03em] text-eggplant">
            We couldn&apos;t find that piece.
          </h1>
          <p className="mt-4 text-[14px] leading-[1.6] text-ink-muted">
            The product link may be outdated or no longer part of the sample
            preview catalogue.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/catalogue"
              className="inline-flex min-h-[46px] items-center justify-center rounded-full bg-raspberry px-7 py-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-white transition-colors hover:bg-eggplant hover:text-butter focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-eggplant"
            >
              Browse Catalogue
            </Link>
            <Link
              href="/"
              className="inline-flex min-h-[46px] items-center justify-center rounded-full border border-eggplant/40 px-7 py-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-eggplant transition-colors hover:border-eggplant hover:bg-eggplant hover:text-butter focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-eggplant"
            >
              Back Home
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
