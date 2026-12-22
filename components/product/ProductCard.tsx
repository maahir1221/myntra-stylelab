"use client";

import Image from "next/image";
import Link from "next/link";
import { formatInr } from "@/lib/utils/format";
import type {
  Product,
  ProductImage,
  ProductSizeOption,
} from "@/types/product";

export interface ProductCardProps {
  /** Canonical product record from the product repository. */
  product: Product;
  /** Controlled wishlist membership state for this product. */
  isWishlisted?: boolean;
  /** Optional callback fired when the user toggles the wishlist control. */
  onToggleWishlist?: (productId: string) => void;
  /**
   * Optional destination URL for the product detail page.
   * Left unset until the detail route exists so no dead links are rendered.
   */
  href?: string;
  /** Eagerly loads above-the-fold catalogue imagery when enabled. */
  eagerImage?: boolean;
  /** Optional layout classes applied to the outer `<article>`. */
  className?: string;
}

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

function getPrimaryImage(product: Product): ProductImage | null {
  if (product.images.length === 0) return null;
  return (
    product.images.find((image) => image.role === "primary") ??
    product.images.find((image) => image.role === "front") ??
    product.images[0]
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

  const discount = Math.round(
    ((originalPriceInr - priceInr) / originalPriceInr) * 100,
  );
  return discount >= 1 ? discount : null;
}

function getSizeSummary(sizes: readonly ProductSizeOption[]): string | null {
  if (sizes.length === 0) return null;

  const available = sizes.filter(
    (option) => option.availability !== "unavailable",
  );

  if (available.length === 0) {
    return "Currently unavailable";
  }

  if (available.length === 1) {
    return available[0].value;
  }

  if (available.length <= 4) {
    return available.map((option) => option.value).join(" · ");
  }

  const preview = available
    .slice(0, 4)
    .map((option) => option.value)
    .join(" · ");
  return `${preview} +${available.length - 4}`;
}

function getAvailabilityLabel(product: Product): string | null {
  if (product.availability === "out-of-stock") return "Out of stock";
  if (product.availability === "low-stock") return "Low stock";
  return null;
}

export function ProductCard({
  product,
  isWishlisted = false,
  onToggleWishlist,
  href,
  eagerImage = false,
  className = "",
}: ProductCardProps) {
  const primaryImage = getPrimaryImage(product);
  const discountPercent = getDiscountPercentage(
    product.priceInr,
    product.originalPriceInr,
  );
  const sizeSummary = getSizeSummary(product.sizes);
  const availabilityLabel = getAvailabilityLabel(product);
  const originalPriceInr = product.originalPriceInr;
  const hasOriginalPrice =
    discountPercent !== null && originalPriceInr !== undefined;

  const mediaFrame = (
    <div className="relative aspect-[3/4] w-full overflow-hidden rounded-card bg-surface">
      {primaryImage ? (
        <Image
          src={primaryImage.src}
          alt={primaryImage.alt || product.name}
          fill
          loading={eagerImage ? "eager" : "lazy"}
          sizes="(max-width: 767px) calc(50vw - 24px), (max-width: 1023px) 31vw, 23vw"
          className="object-cover object-top transition-transform duration-500 ease-out group-hover/card:scale-[1.03]"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-butter/35 px-4 text-center">
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-eggplant">
            {product.categoryLabel}
          </span>
        </div>
      )}
    </div>
  );

  const titleMarkup = (
    <h3 className="mt-1 line-clamp-2 text-[13px] font-semibold leading-snug text-espresso transition-colors duration-200 group-hover/card:text-eggplant sm:text-[14px]">
      {product.name}
    </h3>
  );

  return (
    <article
      className={`group/card flex h-full flex-col${className ? ` ${className}` : ""}`}
    >
      {/* Image Container — Wishlist button stays sibling to optional Link */}
      <div className="relative">
        {href ? (
          <Link
            href={href}
            aria-label={`View ${product.name} by ${product.brand}`}
            className="block rounded-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-eggplant"
          >
            {mediaFrame}
          </Link>
        ) : (
          mediaFrame
        )}

        {onToggleWishlist && (
          <button
            type="button"
            onClick={() => onToggleWishlist(product.id)}
            aria-pressed={isWishlisted}
            aria-label={
              isWishlisted
                ? `Remove ${product.name} from wishlist`
                : `Add ${product.name} to wishlist`
            }
            className={`absolute right-2.5 top-2.5 inline-flex h-10 w-10 items-center justify-center rounded-full border transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-eggplant ${
              isWishlisted
                ? "border-raspberry bg-raspberry text-white hover:bg-eggplant hover:border-eggplant hover:text-butter"
                : "border-espresso/12 bg-cream/95 text-eggplant hover:border-raspberry hover:text-raspberry-deep"
            }`}
          >
            <HeartIcon filled={isWishlisted} />
          </button>
        )}
      </div>

      {/* Unboxed Editorial Product Metadata */}
      <div className="mt-3.5 flex flex-1 flex-col">
        <div className="flex items-baseline justify-between gap-2">
          <p className="truncate text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
            {product.brand}
          </p>
          {availabilityLabel && (
            <span className="shrink-0 text-[10px] font-semibold uppercase tracking-[0.1em] text-raspberry-deep">
              {availabilityLabel}
            </span>
          )}
        </div>

        {href ? (
          <Link
            href={href}
            className="rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-eggplant"
          >
            {titleMarkup}
          </Link>
        ) : (
          titleMarkup
        )}

        <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 tabular-nums">
          <p className="text-[14px] font-bold text-eggplant">
            {formatInr(product.priceInr)}
          </p>
          {hasOriginalPrice && (
            <p className="text-[12px] font-medium text-ink-muted line-through">
              {formatInr(originalPriceInr)}
            </p>
          )}
          {discountPercent !== null && (
            <span className="text-[11px] font-semibold text-raspberry-deep">
              {discountPercent}% off
            </span>
          )}
        </div>

        {sizeSummary && (
          <div className="mt-auto pt-3">
            <p className="border-t border-border-subtle pt-2 text-[11px] leading-snug tracking-[0.04em] text-ink-muted">
              <span className="sr-only">Available sizes: </span>
              {sizeSummary}
            </p>
          </div>
        )}
      </div>
    </article>
  );
}
