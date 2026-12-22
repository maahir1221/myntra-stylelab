"use client";

import Image from "next/image";
import { useId, useLayoutEffect, useState } from "react";
import { CAMPAIGN_MEDIA } from "@/lib/constants/assets";
import { PillButton } from "@/components/ui/PillButton";

export function CampaignSection() {
  const [notice, setNotice] = useState<string | null>(null);
  const headingId = useId();

  useLayoutEffect(() => {
    return () => setNotice(null);
  }, []);

  const campaign = CAMPAIGN_MEDIA.primary;

  return (
    <section
      id="campaign"
      aria-labelledby={headingId}
      className="surface-grainy-eggplant w-full overflow-x-clip text-cream"
    >
      <div className="relative z-10 mx-auto w-full max-w-content px-5 py-14 md:px-10 md:py-20 lg:px-12 lg:py-24 xl:px-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12 md:items-center md:gap-8 lg:gap-12">
          {/* Oversized Asymmetric Campaign Typography */}
          <div className="order-2 md:order-1 md:col-span-6 lg:col-span-7">
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="inline-block h-2 w-2 rounded-full bg-raspberry"
              />
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-rose md:text-[11px]">
                Editorial Campaign — 02
              </p>
            </div>

            <h2
              id={headingId}
              className="mt-5 font-poster text-[clamp(2.85rem,7.8vw,6.8rem)] uppercase leading-[0.88] tracking-[-0.04em] text-butter"
            >
              Bold
              <br />
              <em className="font-display text-[1.06em] font-normal normal-case italic leading-[0.9] tracking-[-0.02em] text-rose">
                silhouette
              </em>
              <br />
              energy<span className="text-raspberry">.</span>
            </h2>

            <p className="mt-6 max-w-[42ch] text-[15px] leading-[1.65] text-cream/90 md:text-[16px]">
              Sculpted outerwear, expressive volume, and unhurried tailoring.
              Designed to move effortlessly between runway drama and everyday
              city streets.
            </p>

            <div className="mt-8 flex flex-col items-stretch gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
              <PillButton
                variant="primary-inverse"
                withArrow
                onClick={() =>
                  setNotice(
                    "The Trending Now campaign experience launches in the next phase.",
                  )
                }
                className="w-full sm:w-auto"
              >
                Explore Campaign
              </PillButton>
              <PillButton
                variant="secondary-inverse"
                onClick={() =>
                  setNotice(
                    "Shop the Look hotspots arrive with the video-led campaign studio.",
                  )
                }
                className="w-full sm:w-auto"
              >
                Shop the Look
              </PillButton>
            </div>

            {notice && (
              <div
                role="status"
                aria-live="polite"
                className="mt-5 flex items-center justify-between gap-4 border-t border-border-eggplant pt-4"
              >
                <p className="text-[12px] font-medium text-butter">{notice}</p>
                <button
                  type="button"
                  onClick={() => setNotice(null)}
                  className="shrink-0 rounded-full border border-border-eggplant-strong px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-cream transition-colors duration-200 hover:bg-butter hover:text-eggplant focus-visible:outline-butter"
                >
                  Close
                </button>
              </div>
            )}
          </div>

          {/* Dominant Full-Height Editorial Campaign Photograph */}
          <figure className="group order-1 md:order-2 md:col-span-6 lg:col-span-5">
            <div className="relative aspect-[3/4] w-full overflow-hidden rounded-card border border-border-eggplant bg-espresso/40">
              <Image
                src={campaign.src}
                alt={campaign.alt}
                fill
                sizes="(max-width: 767px) calc(100vw - 40px), (max-width: 1023px) 46vw, 40vw"
                className="object-cover object-[center_12%] transition-transform duration-700 ease-out group-hover:scale-[1.03]"
              />
            </div>
            <figcaption className="mt-3 flex items-center justify-between gap-4 text-[10px] font-semibold uppercase tracking-[0.16em] text-rose">
              <span className="tabular-nums">{campaign.lookCode}</span>
              <span className="text-right text-cream/80">
                {campaign.caption}
              </span>
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
}
