import type { ReactNode } from "react";
import { ProductCard } from "@/components/product/ProductCard";
import type { Product } from "@/types/product";

export interface ProductGridProps {
  /** Typed list of canonical products to render. */
  products: readonly Product[];
  /** Controlled wishlist identifiers (accepts a Set or array of product IDs). */
  wishlistedIds?: ReadonlySet<string> | readonly string[];
  /** Optional wishlist toggle handler passed down to each ProductCard. */
  onToggleWishlist?: (productId: string) => void;
  /**
   * Optional builder returning a valid product detail href when that route exists.
   * Leave unset to keep cards non-navigating.
   */
  getProductHref?: (product: Product) => string | undefined;
  /** Renders skeleton placeholder cards while data is loading. */
  isLoading?: boolean;
  /** Number of skeleton cards shown when `isLoading` is true. */
  skeletonCount?: number;
  /** Desktop column count (mobile uses 2 columns, tablet uses 3 columns). */
  columns?: 3 | 4;
  /** Number of initial cards whose images should load eagerly. */
  eagerImageCount?: number;
  /** Heading displayed when `products` is empty. */
  emptyTitle?: string;
  /** Supporting copy displayed when `products` is empty. */
  emptyDescription?: string;
  /** Optional caller-supplied action (e.g. reset filters button) for empty state. */
  emptyAction?: ReactNode;
  /** Accessible label for the grid container. */
  ariaLabel?: string;
  /** Optional layout classes applied to the outer container. */
  className?: string;
}

function ProductCardSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col">
      <div className="aspect-[3/4] w-full animate-pulse rounded-card bg-butter/40" />
      <div className="mt-3.5 space-y-2">
        <div className="h-2.5 w-2/5 animate-pulse rounded-sm bg-butter/50" />
        <div className="h-3.5 w-4/5 animate-pulse rounded-sm bg-butter/50" />
        <div className="h-3.5 w-1/3 animate-pulse rounded-sm bg-butter/50" />
        <div className="mt-2 h-3 w-3/5 animate-pulse rounded-sm bg-butter/35" />
      </div>
    </div>
  );
}

function isProductWishlisted(
  wishlistedIds: ReadonlySet<string> | readonly string[] | undefined,
  productId: string,
): boolean {
  if (!wishlistedIds) return false;
  if (Array.isArray(wishlistedIds)) {
    return wishlistedIds.includes(productId);
  }
  return (wishlistedIds as ReadonlySet<string>).has(productId);
}

export function ProductGrid({
  products,
  wishlistedIds,
  onToggleWishlist,
  getProductHref,
  isLoading = false,
  skeletonCount = 8,
  columns = 4,
  eagerImageCount = 0,
  emptyTitle = "No matching pieces found.",
  emptyDescription = "Try adjusting or clearing your filters to explore more styles.",
  emptyAction,
  ariaLabel = "Product catalogue",
  className = "",
}: ProductGridProps) {
  const desktopColumnsClass =
    columns === 3 ? "lg:grid-cols-3" : "lg:grid-cols-4";
  const gridClasses = `grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-6 lg:gap-x-6 xl:gap-x-7 ${desktopColumnsClass}`;

  if (isLoading) {
    const count = Math.max(1, skeletonCount);
    return (
      <div
        role="status"
        aria-live="polite"
        aria-label={`Loading ${ariaLabel.toLowerCase()}`}
        className={className || undefined}
      >
        <span className="sr-only">Loading products…</span>
        <div className={gridClasses}>
          {Array.from({ length: count }, (_, index) => (
            <ProductCardSkeleton key={`skeleton-${index}`} />
          ))}
        </div>
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div
        role="status"
        aria-live="polite"
        className={`rounded-card border border-border-subtle bg-butter/25 px-6 py-14 text-center md:py-20${className ? ` ${className}` : ""}`}
      >
        <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-raspberry-deep">
          Nothing here yet
        </p>
        <h3 className="mt-2 font-display text-[clamp(1.75rem,3.5vw,2.6rem)] font-normal italic leading-[1.05] tracking-[-0.02em] text-eggplant">
          {emptyTitle}
        </h3>
        <p className="mx-auto mt-3 max-w-[42ch] text-[14px] leading-[1.6] text-ink-muted">
          {emptyDescription}
        </p>
        {emptyAction && <div className="mt-6">{emptyAction}</div>}
      </div>
    );
  }

  return (
    <div
      role="region"
      aria-label={ariaLabel}
      className={className || undefined}
    >
      <div className={gridClasses}>
        {products.map((product, index) => (
          <ProductCard
            key={product.id}
            product={product}
            isWishlisted={isProductWishlisted(wishlistedIds, product.id)}
            onToggleWishlist={onToggleWishlist}
            href={getProductHref?.(product)}
            eagerImage={index < eagerImageCount}
          />
        ))}
      </div>
    </div>
  );
}
