"use client";

import Image from "next/image";
import { useId, useLayoutEffect, useState } from "react";
import {
  CATEGORY_MEDIA,
  type CategoryAsset,
  type CategoryId,
} from "@/lib/constants/assets";
import { PillArrow } from "@/components/ui/PillButton";

export function CategoryDiscovery() {
  const [selectedId, setSelectedId] = useState<CategoryId | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const headingId = useId();

  // Clear transient preview notices when navigating away under Next.js 16 <Activity>.
  useLayoutEffect(() => {
    return () => {
      setSelectedId(null);
      setNotice(null);
    };
  }, []);

  function handleSelectCategory(category: CategoryAsset) {
    setSelectedId(category.id);
    setNotice(`${category.name} — ${category.statusMessage}`);
  }

  function clearNotice() {
    setSelectedId(null);
    setNotice(null);
  }

  return (
    <section
      id="categories"
      aria-labelledby={headingId}
      className="w-full border-y border-border-subtle bg-cream text-espresso"
    >
      <div className="mx-auto w-full max-w-content px-5 py-10 md:px-10 md:py-12 lg:px-12 lg:py-14 xl:px-16">
        {/* Compact Editorial Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-raspberry-deep">
              Shop by Category
            </p>
            <h2
              id={headingId}
              className="mt-1 font-poster text-[clamp(1.75rem,3.4vw,2.75rem)] uppercase leading-none tracking-[-0.03em] text-eggplant"
            >
              The Edit<span className="text-raspberry">.</span>
            </h2>
          </div>

          <p className="text-[12px] font-medium text-ink-muted">
            <span className="lg:hidden">Swipe to explore all 6 chapters</span>
            <span className="hidden lg:inline">
              Six curated fashion chapters — select to preview
            </span>
          </p>
        </div>

        {/* Horizontal Photographic Category Strip
            - Mobile / Tablet: smooth snap horizontal scrolling rail
            - Desktop (lg+): crisp 6-column horizontal photographic row */}
        <div
          role="list"
          aria-label="Fashion categories"
          className="scrollbar-none -mx-5 mt-6 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 md:-mx-10 md:px-10 lg:mx-0 lg:mt-8 lg:grid lg:grid-cols-6 lg:gap-4 lg:overflow-visible lg:px-0 lg:pb-0 xl:gap-5"
        >
          {CATEGORY_MEDIA.map((category) => {
            const isSelected = selectedId === category.id;
            return (
              <div
                key={category.id}
                role="listitem"
                id={`category-${category.id}`}
                className="w-[152px] shrink-0 snap-start sm:w-[176px] lg:w-auto lg:shrink"
              >
                <button
                  type="button"
                  onClick={() => handleSelectCategory(category)}
                  aria-pressed={isSelected}
                  aria-label={`Explore ${category.name} — ${category.tagline}`}
                  className="group/cat block w-full text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-eggplant"
                >
                  <div
                    className={`relative aspect-[3/4] w-full overflow-hidden rounded-card bg-butter/40 transition-shadow duration-200 ${
                      isSelected
                        ? "ring-2 ring-raspberry ring-offset-2 ring-offset-cream"
                        : ""
                    }`}
                  >
                    <Image
                      src={category.src}
                      alt={category.alt}
                      fill
                      sizes="(max-width: 1023px) 176px, 16vw"
                      className={`object-cover ${category.objectPositionClass} transition-transform duration-500 ease-out group-hover/cat:scale-[1.045]`}
                    />
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2">
                    <span
                      className={`text-[12px] font-extrabold uppercase tracking-[0.06em] transition-colors duration-200 ${
                        isSelected
                          ? "text-raspberry-deep"
                          : "text-eggplant group-hover/cat:text-raspberry-deep"
                      }`}
                    >
                      {category.name}
                    </span>
                    <span
                      aria-hidden="true"
                      className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors duration-200 ${
                        isSelected
                          ? "border-raspberry bg-raspberry text-white"
                          : "border-border-strong text-eggplant group-hover/cat:border-raspberry group-hover/cat:bg-raspberry group-hover/cat:text-white"
                      }`}
                    >
                      <PillArrow className="h-3 w-3 group-hover/cat:translate-x-0.5" />
                    </span>
                  </div>

                  <p className="mt-0.5 line-clamp-1 text-[11px] font-medium text-ink-muted">
                    {category.index} — {category.tagline}
                  </p>
                </button>
              </div>
            );
          })}
        </div>

        {/* Preserved Honest Placeholder Announcement & Dismissal */}
        {notice && (
          <div
            role="status"
            aria-live="polite"
            className="mt-6 flex items-center justify-between gap-4 rounded-card bg-eggplant px-5 py-3.5 text-cream"
          >
            <p className="text-[13px] font-medium leading-snug text-cream">
              {notice}
            </p>
            <button
              type="button"
              onClick={clearNotice}
              aria-label="Dismiss category notice"
              className="shrink-0 rounded-full border border-border-eggplant-strong px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-butter transition-colors duration-200 hover:border-butter hover:bg-butter hover:text-eggplant focus-visible:outline-butter"
            >
              Close
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
