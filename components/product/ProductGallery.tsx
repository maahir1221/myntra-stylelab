"use client";

import Image from "next/image";
import { useRef, useState, type TouchEvent } from "react";
import type { ProductImage } from "@/types/product";

export interface ProductGalleryProps {
  productName: string;
  images: readonly ProductImage[];
  categoryLabel: string;
}

function ChevronIcon({ direction }: { direction: "left" | "right" }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {direction === "left" ? (
        <path d="M10 3.5L5.5 8l4.5 4.5" />
      ) : (
        <path d="M6 3.5L10.5 8 6 12.5" />
      )}
    </svg>
  );
}

const ROLE_LABELS: Record<ProductImage["role"], string> = {
  primary: "Main View",
  front: "Front View",
  back: "Back View",
  detail: "Detail View",
  lifestyle: "Editorial View",
};

export function ProductGallery({
  productName,
  images,
  categoryLabel,
}: ProductGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const touchStartXRef = useRef<number | null>(null);

  const safeIndex = images.length > 0 ? Math.min(activeIndex, images.length - 1) : 0;
  const activeImage = images[safeIndex] ?? null;
  const hasMultipleImages = images.length > 1;

  function goToPrevious() {
    if (!hasMultipleImages) return;
    setActiveIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  }

  function goToNext() {
    if (!hasMultipleImages) return;
    setActiveIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
  }

  function handleTouchStart(event: TouchEvent<HTMLDivElement>) {
    if (!hasMultipleImages) return;
    touchStartXRef.current = event.touches[0]?.clientX ?? null;
  }

  function handleTouchEnd(event: TouchEvent<HTMLDivElement>) {
    if (!hasMultipleImages || touchStartXRef.current === null) return;
    const endX = event.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const deltaX = endX - touchStartXRef.current;
    touchStartXRef.current = null;

    if (Math.abs(deltaX) >= 48) {
      if (deltaX > 0) {
        goToPrevious();
      } else {
        goToNext();
      }
    }
  }

  return (
    <div
      className="flex flex-col gap-4"
      tabIndex={hasMultipleImages ? 0 : undefined}
      onKeyDown={
        hasMultipleImages
          ? (event) => {
              if (event.key === "ArrowLeft") {
                event.preventDefault();
                goToPrevious();
              } else if (event.key === "ArrowRight") {
                event.preventDefault();
                goToNext();
              }
            }
          : undefined
      }
      aria-label={`${productName} image gallery`}
    >
      {/* Dominant 3:4 Editorial Photography Stage (zero grain over product photography) */}
      <div
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="relative aspect-[3/4] w-full overflow-hidden rounded-card bg-surface"
        style={{ touchAction: hasMultipleImages ? "pan-y" : undefined }}
      >
        {activeImage ? (
          <Image
            key={activeImage.id}
            src={activeImage.src}
            alt={activeImage.alt || productName}
            fill
            preload
            fetchPriority="high"
            sizes="(max-width: 1023px) calc(100vw - 40px), 56vw"
            className="object-cover object-top transition-opacity duration-200 ease-out"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-butter/40 px-6 text-center">
            <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-eggplant">
              {categoryLabel}
            </span>
          </div>
        )}

        {/* Quiet View Label Pill — shown only for multi-angle galleries */}
        {activeImage && hasMultipleImages && (
          <span className="pointer-events-none absolute left-3.5 top-3.5 inline-flex items-center rounded-full bg-cream/92 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-eggplant">
            {ROLE_LABELS[activeImage.role]}
          </span>
        )}

        {/* Navigation Arrows — rendered only when multiple views exist */}
        {hasMultipleImages && (
          <>
            <button
              type="button"
              onClick={goToPrevious}
              aria-label="Previous product image"
              className="absolute left-3 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-espresso/15 bg-cream/95 text-eggplant transition-colors duration-150 hover:border-eggplant hover:bg-eggplant hover:text-butter focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-eggplant"
            >
              <ChevronIcon direction="left" />
            </button>
            <button
              type="button"
              onClick={goToNext}
              aria-label="Next product image"
              className="absolute right-3 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-espresso/15 bg-cream/95 text-eggplant transition-colors duration-150 hover:border-eggplant hover:bg-eggplant hover:text-butter focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-eggplant"
            >
              <ChevronIcon direction="right" />
            </button>

            <span className="sr-only" aria-live="polite">
              Image {safeIndex + 1} of {images.length} —{" "}
              {ROLE_LABELS[activeImage?.role ?? "primary"]}
            </span>
          </>
        )}
      </div>

      {/* Minimal Thumbnails — rendered only when multiple views exist */}
      {hasMultipleImages && (
        <div
          role="tablist"
          aria-label="Select product image view"
          className="flex flex-wrap items-center gap-3"
        >
          {images.map((image, index) => {
            const isActive = index === safeIndex;
            return (
              <button
                key={image.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`View image ${index + 1}: ${ROLE_LABELS[image.role]}`}
                onClick={() => setActiveIndex(index)}
                className="group/thumb flex flex-col items-center gap-1.5 rounded-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-eggplant"
              >
                <span
                  className={`relative block aspect-[3/4] w-16 overflow-hidden rounded-card bg-surface transition-opacity ${
                    isActive
                      ? "opacity-100 ring-2 ring-eggplant ring-offset-2 ring-offset-cream"
                      : "opacity-70 hover:opacity-100"
                  }`}
                >
                  <Image
                    src={image.src}
                    alt={image.alt || `${productName} view ${index + 1}`}
                    fill
                    sizes="64px"
                    className="object-cover object-top"
                  />
                </span>
                {/* Pill-shaped active indicator */}
                <span
                  aria-hidden="true"
                  className={`h-1 rounded-full transition-all duration-200 ${
                    isActive
                      ? "w-8 bg-raspberry"
                      : "w-3 bg-border-subtle group-hover/thumb:bg-border-strong"
                  }`}
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
