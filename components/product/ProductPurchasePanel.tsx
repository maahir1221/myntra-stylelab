"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useCart } from "@/lib/cart/cart-context";
import {
  getFitProfileServerSnapshot,
  readFitProfileSnapshot,
  recommendSize,
  subscribeFitProfile,
} from "@/lib/fit/fit-advisor";
import { formatInr } from "@/lib/utils/format";
import { CONFIDENCE_LABELS } from "@/types/fit";
import {
  CUT_LABELS,
  type Product,
  type ProductFitBias,
} from "@/types/product";

export interface ProductPurchasePanelProps {
  product: Product;
}

const FIT_BIAS_LABELS: Record<ProductFitBias, string> = {
  "runs-small": "Runs slightly small",
  "true-to-size": "True to size",
  "runs-large": "Runs slightly large",
  "one-size": "One size fit",
};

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

function BagIcon() {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="square"
      aria-hidden="true"
    >
      <path d="M5.5 8h13l1 12.5H4.5L5.5 8z" />
      <path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
    </svg>
  );
}

function getDiscountPercentage(
  priceInr: number,
  originalPriceInr: number | undefined,
): number | null {
  if (
    originalPriceInr === undefined ||
    !Number.isFinite(priceInr) ||
    !Number.isFinite(originalPriceInr) ||
    priceInr <= 0 ||
    originalPriceInr <= priceInr
  ) {
    return null;
  }

  const pct = Math.round(((originalPriceInr - priceInr) / originalPriceInr) * 100);
  return pct >= 1 ? pct : null;
}

export function ProductPurchasePanel({ product }: ProductPurchasePanelProps) {
  const { addItem } = useCart();
  const fitProfile = useSyncExternalStore(
    subscribeFitProfile,
    readFitProfileSnapshot,
    getFitProfileServerSnapshot,
  );
  const fitRecommendation = useMemo(() => {
    if (!fitProfile) return null;
    const result = recommendSize({ profile: fitProfile, product });
    return result.recommendedSize ? result : null;
  }, [fitProfile, product]);

  const requiresSize = product.sizes.length > 0;
  const availableSizes = product.sizes.filter(
    (s) => s.availability !== "unavailable",
  );
  const initialSize =
    availableSizes.length === 1 ? availableSizes[0].value : null;

  const [selectedColour, setSelectedColour] = useState<string>(
    product.colours[0]?.name ?? "",
  );
  const [selectedSize, setSelectedSize] = useState<string | null>(initialSize);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [bagState, setBagState] = useState<"idle" | "adding" | "added">("idle");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [sizeError, setSizeError] = useState(false);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const discountPercent = getDiscountPercentage(
    product.priceInr,
    product.originalPriceInr,
  );
  const originalPriceInr = product.originalPriceInr;
  const hasOriginalPrice =
    discountPercent !== null && originalPriceInr !== undefined;
  const isOutOfStock =
    product.availability === "out-of-stock" ||
    (requiresSize && availableSizes.length === 0);

  const primaryImage =
    product.images.find((img) => img.role === "primary") ??
    product.images.find((img) => img.role === "front") ??
    product.images[0] ??
    null;

  const statusLabel =
    product.availability === "out-of-stock"
      ? "Out of stock"
      : product.availability === "low-stock"
        ? "Low stock"
        : null;

  function handleSelectSize(value: string) {
    setSelectedSize(value);
    setSizeError(false);
    setFeedback(null);
    if (bagState === "added") setBagState("idle");
  }

  function handleAddToBag() {
    if (isOutOfStock || bagState === "adding") return;

    if (requiresSize) {
      if (!selectedSize) {
        setSizeError(true);
        setFeedback("Please select a size to continue.");
        return;
      }

      const selectedOption = product.sizes.find(
        (option) => option.value === selectedSize,
      );
      if (!selectedOption || selectedOption.availability === "unavailable") {
        setSizeError(true);
        setFeedback("The selected size is currently unavailable.");
        return;
      }
    }

    setSizeError(false);
    setBagState("adding");
    setFeedback(null);

    addItem({
      productId: product.id,
      slug: product.slug,
      name: product.name,
      brand: product.brand,
      image: primaryImage
        ? {
            src: primaryImage.src,
            alt: primaryImage.alt || product.name,
            width: primaryImage.width,
            height: primaryImage.height,
          }
        : null,
      unitPriceInr: product.priceInr,
      ...(requiresSize && selectedSize ? { selectedSize } : {}),
      ...(selectedColour ? { selectedColour } : {}),
      quantity: 1,
    });

    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setBagState("added");
      const variantDetails = [
        requiresSize && selectedSize ? selectedSize : null,
        selectedColour || null,
      ]
        .filter(Boolean)
        .join(", ");
      setFeedback(
        `Added ${product.name}${variantDetails ? ` (${variantDetails})` : ""} to your bag.`,
      );
    }, 180);
  }

  function handleToggleWishlist() {
    setIsWishlisted((prev) => {
      const next = !prev;
      setFeedback(
        next
          ? `Saved "${product.name}" to session wishlist.`
          : `Removed "${product.name}" from session wishlist.`,
      );
      return next;
    });
  }

  return (
    <div className="flex flex-col">
      {/* 1. Understated Brand + Optional Exceptional Status Only */}
      <div className="flex items-center justify-between gap-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-raspberry-deep">
          {product.brand}
        </p>
        {statusLabel && (
          <span className="inline-flex items-center rounded-full border border-raspberry/30 bg-butter/50 px-3 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-eggplant">
            {statusLabel}
          </span>
        )}
      </div>

      {/* 2. Large Editorial Product Name */}
      <h1 className="mt-2.5 font-display text-[clamp(2.5rem,4.6vw,4rem)] font-normal leading-[0.94] tracking-[-0.03em] text-eggplant">
        {product.name}
      </h1>

      {/* 3. Prominent Current Price */}
      <div className="mt-5 flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-border-subtle pb-7 tabular-nums">
        <p className="text-[clamp(1.75rem,3vw,2.35rem)] font-bold leading-none tracking-[-0.02em] text-espresso">
          {formatInr(product.priceInr)}
        </p>

        {hasOriginalPrice && (
          <p className="text-[15px] font-medium text-ink-muted line-through">
            {formatInr(originalPriceInr)}
          </p>
        )}

        {discountPercent !== null && (
          <span className="text-[12px] font-semibold text-raspberry-deep">
            {discountPercent}% off
          </span>
        )}
      </div>

      {/* 4. Compact Colour Selector */}
      {product.colours.length > 0 && (
        <div className="mt-7">
          <div className="flex items-baseline justify-between gap-4">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-eggplant">
              Colour
            </p>
            <p className="text-[12px] font-medium text-ink-muted">
              {selectedColour}
            </p>
          </div>

          <div
            role="radiogroup"
            aria-label="Select colour"
            className="mt-3 flex flex-wrap gap-2"
          >
            {product.colours.map((colour) => {
              const isSelected = selectedColour === colour.name;
              return (
                <button
                  key={colour.variantId ?? colour.name}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => {
                    setSelectedColour(colour.name);
                    setFeedback(null);
                  }}
                  className={`inline-flex min-h-[38px] items-center gap-2 rounded-full border px-3.5 py-1.5 text-[12px] font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-eggplant ${
                    isSelected
                      ? "border-eggplant bg-eggplant text-cream"
                      : "border-border-strong bg-transparent text-espresso hover:border-eggplant"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`h-3.5 w-3.5 shrink-0 rounded-full border ${
                      isSelected ? "border-cream/60" : "border-espresso/25"
                    }`}
                    style={{ backgroundColor: colour.hex }}
                  />
                  <span>{colour.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 5. Compact Size Selector */}
      {product.sizes.length > 0 && (
        <div className="mt-7">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-eggplant">
              Size
              {selectedSize && (
                <span className="ml-2 font-semibold text-ink-muted">
                  {selectedSize}
                </span>
              )}
            </p>
            <Link
              href={`/fit-advisor?product=${encodeURIComponent(product.slug)}`}
              className="inline-flex min-h-[30px] items-center rounded-full border border-eggplant/25 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-eggplant transition-colors duration-150 hover:border-eggplant hover:bg-eggplant hover:text-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-eggplant"
            >
              Find My Size
            </Link>
          </div>

          <div
            role="radiogroup"
            aria-label="Select size"
            aria-invalid={sizeError || undefined}
            className="mt-3 flex flex-wrap gap-2"
          >
            {product.sizes.map((sizeOpt) => {
              const isUnavailable = sizeOpt.availability === "unavailable";
              const isLowStock = sizeOpt.availability === "low-stock";
              const isSelected = selectedSize === sizeOpt.value;

              return (
                <button
                  key={sizeOpt.value}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  disabled={isUnavailable}
                  onClick={() => handleSelectSize(sizeOpt.value)}
                  className={`inline-flex min-h-[42px] min-w-[54px] items-center justify-center rounded-full border px-4 py-2 text-[12px] font-semibold tracking-[0.04em] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-eggplant ${
                    isUnavailable
                      ? "cursor-not-allowed border-border-subtle bg-transparent text-ink-muted/55 line-through"
                      : isSelected
                        ? "border-eggplant bg-eggplant text-cream"
                        : sizeError
                          ? "border-raspberry bg-transparent text-espresso hover:border-eggplant"
                          : "border-border-strong bg-transparent text-espresso hover:border-eggplant hover:text-eggplant"
                  }`}
                >
                  <span>{sizeOpt.value}</span>
                  {isLowStock && !isSelected && (
                    <span className="sr-only"> (low stock)</span>
                  )}
                  {isUnavailable && (
                    <span className="sr-only"> (unavailable)</span>
                  )}
                </button>
              );
            })}
          </div>

          {fitRecommendation && fitRecommendation.recommendedSize && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-full border border-border-subtle bg-butter/40 px-4 py-2 text-[11px] text-espresso">
              <p>
                Estimated fit:{" "}
                <strong className="font-bold text-eggplant">
                  {fitRecommendation.recommendedSize}
                </strong>{" "}
                <span className="text-ink-muted">
                  ({CONFIDENCE_LABELS[fitRecommendation.confidence]})
                </span>
              </p>
              {selectedSize !== fitRecommendation.recommendedSize ? (
                <button
                  type="button"
                  onClick={() =>
                    handleSelectSize(fitRecommendation.recommendedSize!)
                  }
                  className="font-bold uppercase tracking-[0.1em] text-raspberry-deep underline underline-offset-4 transition-colors hover:text-eggplant focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-eggplant"
                >
                  Select {fitRecommendation.recommendedSize}
                </button>
              ) : (
                <span className="font-semibold uppercase tracking-[0.1em] text-eggplant">
                  Selected
                </span>
              )}
            </div>
          )}
        </div>
      )}

      {/* 6. Prominent Add to Bag Pill CTA + 7. Compact Wishlist Action */}
      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
        <button
          type="button"
          onClick={handleAddToBag}
          disabled={isOutOfStock || bagState === "adding"}
          className={`inline-flex min-h-[52px] w-full flex-1 items-center justify-center gap-2.5 rounded-full px-8 py-3.5 text-[12px] font-bold uppercase tracking-[0.14em] transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-eggplant ${
            isOutOfStock
              ? "cursor-not-allowed bg-border-subtle text-ink-muted"
              : bagState === "adding"
                ? "cursor-wait bg-raspberry-deep text-white"
                : bagState === "added"
                  ? "bg-eggplant text-cream hover:bg-raspberry hover:text-white"
                  : "bg-raspberry text-white hover:bg-eggplant hover:text-cream"
          }`}
        >
          <BagIcon />
          <span>
            {isOutOfStock
              ? "Currently Unavailable"
              : bagState === "adding"
                ? "Adding…"
                : bagState === "added"
                  ? "Added to Bag"
                  : "Add to Bag"}
          </span>
        </button>

        <button
          type="button"
          onClick={handleToggleWishlist}
          aria-pressed={isWishlisted}
          aria-label={
            isWishlisted
              ? `Remove ${product.name} from wishlist`
              : `Add ${product.name} to wishlist`
          }
          className={`inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full border px-6 py-3.5 text-[11px] font-semibold uppercase tracking-[0.12em] transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-eggplant sm:w-auto ${
            isWishlisted
              ? "border-eggplant bg-eggplant text-cream hover:bg-raspberry hover:border-raspberry hover:text-white"
              : "border-eggplant/35 bg-transparent text-eggplant hover:border-eggplant hover:bg-eggplant hover:text-cream"
          }`}
        >
          <HeartIcon filled={isWishlisted} />
          <span>{isWishlisted ? "Saved" : "Wishlist"}</span>
        </button>
      </div>

      {/* Inline Validation / Action Feedback */}
      {feedback && (
        <div
          role="status"
          aria-live="polite"
          className={`mt-3 flex flex-wrap items-center justify-between gap-3 text-[12px] font-medium leading-relaxed ${
            sizeError ? "text-raspberry-deep" : "text-eggplant"
          }`}
        >
          <p>{feedback}</p>
          {bagState === "added" && !sizeError && (
            <Link
              href="/cart"
              className="shrink-0 text-[11px] font-bold uppercase tracking-[0.12em] text-raspberry-deep underline underline-offset-4 transition-colors hover:text-eggplant"
            >
              View Bag
            </Link>
          )}
        </div>
      )}

      {/* Minimal Collapsed-by-Default Editorial Accordions */}
      <div className="mt-10 divide-y divide-border-subtle border-y border-border-subtle">
        <details className="group py-4">
          <summary className="flex cursor-pointer list-none items-center justify-between text-[11px] font-bold uppercase tracking-[0.16em] text-eggplant focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-eggplant [&::-webkit-details-marker]:hidden">
            <span>Description</span>
            <span
              aria-hidden="true"
              className="text-[15px] font-normal text-ink-muted transition-transform duration-200 group-open:rotate-45"
            >
              +
            </span>
          </summary>
          <p className="mt-3 max-w-[52ch] text-[13px] leading-[1.65] text-ink-muted">
            {product.description}
          </p>
        </details>

        <details className="group py-4">
          <summary className="flex cursor-pointer list-none items-center justify-between text-[11px] font-bold uppercase tracking-[0.16em] text-eggplant focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-eggplant [&::-webkit-details-marker]:hidden">
            <span>Fit &amp; Materials</span>
            <span
              aria-hidden="true"
              className="text-[15px] font-normal text-ink-muted transition-transform duration-200 group-open:rotate-45"
            >
              +
            </span>
          </summary>
          <dl className="mt-3 grid grid-cols-1 gap-2 text-[12px] leading-[1.55] text-ink-muted sm:grid-cols-[110px_1fr] sm:gap-x-4">
            <dt className="font-semibold text-espresso">Fit</dt>
            <dd>
              {CUT_LABELS[product.fitInfo.cut]} ·{" "}
              {FIT_BIAS_LABELS[product.fitInfo.fitBias]}
            </dd>
            <dt className="font-semibold text-espresso">Notes</dt>
            <dd>{product.fitInfo.fitNotes}</dd>
            <dt className="font-semibold text-espresso">Material</dt>
            <dd>{product.fitInfo.fabric}</dd>
            <dt className="font-semibold text-espresso">Care</dt>
            <dd>{product.fitInfo.care}</dd>
            <dt className="font-semibold text-espresso">Size Guide</dt>
            <dd className="tabular-nums">{product.fitInfo.sizeGuideRef}</dd>
          </dl>
        </details>

        <details className="group py-4">
          <summary className="flex cursor-pointer list-none items-center justify-between text-[11px] font-bold uppercase tracking-[0.16em] text-eggplant focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-eggplant [&::-webkit-details-marker]:hidden">
            <span>Delivery &amp; Returns</span>
            <span
              aria-hidden="true"
              className="text-[15px] font-normal text-ink-muted transition-transform duration-200 group-open:rotate-45"
            >
              +
            </span>
          </summary>
          <div className="mt-3 space-y-2 text-[12px] leading-[1.6] text-ink-muted">
            <p>{product.fitInfo.returnPolicyNote}</p>
            <p className="tabular-nums">Code: {product.id}</p>
            {product.isMock && (
              <p className="text-[11px]">
                Sample preview data — not live inventory or pricing.
              </p>
            )}
          </div>
        </details>
      </div>
    </div>
  );
}
