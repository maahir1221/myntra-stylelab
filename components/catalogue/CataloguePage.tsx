"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { ProductGrid } from "@/components/product/ProductGrid";
import { PillButton } from "@/components/ui/PillButton";
import {
  normalizeCatalogueFilters,
  parseCatalogueSearchParams,
  queryCatalogue,
  serializeCatalogueSearchParams,
} from "@/lib/utils/catalogue";
import { formatInr } from "@/lib/utils/format";
import {
  CATALOGUE_SORT_LABELS,
  CATALOGUE_SORT_OPTIONS,
  CATEGORY_LABELS,
  CUT_LABELS,
  OCCASION_LABELS,
  type CatalogueFacets,
  type CatalogueFilters,
  type CatalogueSortOption,
  type Product,
} from "@/types/product";

export interface CataloguePageProps {
  /** Initial product catalogue loaded through the async product repository. */
  initialProducts: readonly Product[];
  /** Initial facets computed by the product repository. */
  facets: CatalogueFacets;
}

const CATALOGUE_PARAM_KEYS = new Set([
  "q",
  "category",
  "minPrice",
  "maxPrice",
  "size",
  "colour",
  "fit",
  "occasion",
  "sort",
]);

const PRICE_PRESETS: readonly {
  readonly id: string;
  readonly label: string;
  readonly minPrice?: number;
  readonly maxPrice?: number;
}[] = [
  { id: "under-3k", label: "Under ₹3,000", maxPrice: 3000 },
  { id: "3k-8k", label: "₹3,000 – ₹8,000", minPrice: 3000, maxPrice: 8000 },
  { id: "8k-plus", label: "₹8,000+", minPrice: 8000 },
];

interface ActiveChip {
  readonly id: string;
  readonly label: string;
  readonly onRemove: () => void;
}

function SearchIcon() {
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
      <circle cx="11" cy="11" r="7" />
      <line x1="16.5" y1="16.5" x2="21" y2="21" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="square"
      aria-hidden="true"
    >
      <line x1="5" y1="5" x2="19" y2="19" />
      <line x1="19" y1="5" x2="5" y2="19" />
    </svg>
  );
}

function FilterIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="square"
      aria-hidden="true"
    >
      <line x1="3" y1="6" x2="21" y2="6" />
      <line x1="6" y1="12" x2="18" y2="12" />
      <line x1="9" y1="18" x2="15" y2="18" />
    </svg>
  );
}

function toggleArrayValue<T extends string>(
  current: readonly T[] | undefined,
  value: T,
): T[] | undefined {
  const list = current ? [...current] : [];
  const existingIndex = list.findIndex(
    (entry) => entry.toLowerCase() === value.toLowerCase(),
  );

  if (existingIndex >= 0) {
    list.splice(existingIndex, 1);
  } else {
    list.push(value);
  }

  return list.length > 0 ? list : undefined;
}

function countActiveFilters(filters: CatalogueFilters): number {
  let count = 0;
  if (filters.q) count += 1;
  count += filters.category?.length ?? 0;
  if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
    count += 1;
  }
  count += filters.size?.length ?? 0;
  count += filters.colour?.length ?? 0;
  count += filters.fit?.length ?? 0;
  count += filters.occasion?.length ?? 0;
  return count;
}

function buildCatalogueUrl(
  pathname: string,
  currentParams: URLSearchParams,
  nextFilters: CatalogueFilters,
): string {
  const params = serializeCatalogueSearchParams(nextFilters);

  // Preserve unrelated query parameters intact.
  currentParams.forEach((value, key) => {
    if (!CATALOGUE_PARAM_KEYS.has(key)) {
      params.append(key, value);
    }
  });

  const qs = params.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

function parsePriceField(raw: string): number | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < 0) return undefined;
  return parsed;
}

interface FilterControlsProps {
  idPrefix: string;
  facets: CatalogueFacets;
  filters: CatalogueFilters;
  onUpdate: (patch: Partial<CatalogueFilters>) => void;
}

function FilterControls({
  idPrefix,
  facets,
  filters,
  onUpdate,
}: FilterControlsProps) {
  const minInputRef = useRef<HTMLInputElement>(null);
  const maxInputRef = useRef<HTMLInputElement>(null);

  function handlePriceApply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const minPrice = parsePriceField(minInputRef.current?.value ?? "");
    const maxPrice = parsePriceField(maxInputRef.current?.value ?? "");
    onUpdate({ minPrice, maxPrice });
  }

  return (
    <div className="divide-y divide-border-subtle">
      {/* Category */}
      <details open className="group py-5 first:pt-0">
        <summary className="flex cursor-pointer list-none items-center justify-between text-[11px] font-bold uppercase tracking-[0.16em] text-eggplant focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-eggplant [&::-webkit-details-marker]:hidden">
          <span>Category</span>
          <span
            aria-hidden="true"
            className="text-[14px] font-normal text-ink-muted transition-transform duration-200 group-open:rotate-45"
          >
            +
          </span>
        </summary>
        <ul className="mt-3.5 space-y-1.5">
          {facets.categories.map((option) => {
            const isChecked =
              filters.category?.includes(option.value) ?? false;
            const inputId = `${idPrefix}-cat-${option.value}`;
            return (
              <li key={option.value}>
                <label
                  htmlFor={inputId}
                  className="flex min-h-[36px] cursor-pointer items-center justify-between gap-2 rounded-sm py-1 text-[13px] text-espresso transition-colors duration-150 hover:text-eggplant"
                >
                  <span className="flex items-center gap-2.5">
                    <input
                      id={inputId}
                      type="checkbox"
                      checked={isChecked}
                      onChange={() =>
                        onUpdate({
                          category: toggleArrayValue(
                            filters.category,
                            option.value,
                          ),
                        })
                      }
                      className="h-4 w-4 rounded-sm border-border-strong accent-raspberry"
                    />
                    <span className={isChecked ? "font-semibold text-eggplant" : ""}>
                      {option.label}
                    </span>
                  </span>
                  <span className="text-[11px] text-ink-muted tabular-nums">
                    {option.count}
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      </details>

      {/* Price Range */}
      <details open className="group py-5">
        <summary className="flex cursor-pointer list-none items-center justify-between text-[11px] font-bold uppercase tracking-[0.16em] text-eggplant focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-eggplant [&::-webkit-details-marker]:hidden">
          <span>Price Range</span>
          <span
            aria-hidden="true"
            className="text-[14px] font-normal text-ink-muted transition-transform duration-200 group-open:rotate-45"
          >
            +
          </span>
        </summary>

        <div className="mt-3.5 space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {PRICE_PRESETS.map((preset) => {
              const active =
                filters.minPrice === preset.minPrice &&
                filters.maxPrice === preset.maxPrice;
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    onUpdate(
                      active
                        ? { minPrice: undefined, maxPrice: undefined }
                        : {
                            minPrice: preset.minPrice,
                            maxPrice: preset.maxPrice,
                          },
                    )
                  }
                  className={`rounded-full border px-3 py-1.5 text-[11px] font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-eggplant ${
                    active
                      ? "border-raspberry bg-raspberry text-white"
                      : "border-border-strong bg-surface text-espresso hover:border-eggplant hover:text-eggplant"
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          <form
            key={`${filters.minPrice ?? ""}-${filters.maxPrice ?? ""}`}
            onSubmit={handlePriceApply}
            className="space-y-2.5"
          >
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label
                  htmlFor={`${idPrefix}-min-price`}
                  className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-muted"
                >
                  Min (₹)
                </label>
                <input
                  ref={minInputRef}
                  id={`${idPrefix}-min-price`}
                  type="number"
                  min={0}
                  inputMode="numeric"
                  defaultValue={filters.minPrice ?? ""}
                  placeholder={String(facets.priceRange.min)}
                  className="h-9 w-full rounded-control border border-border-strong bg-surface px-2.5 text-[13px] text-espresso tabular-nums placeholder:text-ink-muted/70 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-eggplant"
                />
              </div>
              <div>
                <label
                  htmlFor={`${idPrefix}-max-price`}
                  className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-muted"
                >
                  Max (₹)
                </label>
                <input
                  ref={maxInputRef}
                  id={`${idPrefix}-max-price`}
                  type="number"
                  min={0}
                  inputMode="numeric"
                  defaultValue={filters.maxPrice ?? ""}
                  placeholder={String(facets.priceRange.max)}
                  className="h-9 w-full rounded-control border border-border-strong bg-surface px-2.5 text-[13px] text-espresso tabular-nums placeholder:text-ink-muted/70 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-eggplant"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full rounded-full border border-eggplant/35 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-eggplant transition-colors duration-150 hover:border-eggplant hover:bg-eggplant hover:text-butter focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-eggplant"
            >
              Apply Price
            </button>
          </form>
        </div>
      </details>

      {/* Size */}
      <details open className="group py-5">
        <summary className="flex cursor-pointer list-none items-center justify-between text-[11px] font-bold uppercase tracking-[0.16em] text-eggplant focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-eggplant [&::-webkit-details-marker]:hidden">
          <span>Size</span>
          <span
            aria-hidden="true"
            className="text-[14px] font-normal text-ink-muted transition-transform duration-200 group-open:rotate-45"
          >
            +
          </span>
        </summary>
        <div className="mt-3.5 flex flex-wrap gap-2">
          {facets.sizes.map((option) => {
            const isActive =
              filters.size?.some(
                (entry) => entry.toLowerCase() === option.value.toLowerCase(),
              ) ?? false;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={isActive}
                onClick={() =>
                  onUpdate({
                    size: toggleArrayValue(filters.size, option.value),
                  })
                }
                className={`min-h-[36px] rounded-full border px-3 py-1 text-[11px] font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-eggplant ${
                  isActive
                    ? "border-raspberry bg-raspberry text-white"
                    : "border-border-strong bg-surface text-espresso hover:border-eggplant hover:text-eggplant"
                }`}
              >
                {option.label}
                <span
                  className={`ml-1.5 text-[10px] tabular-nums ${
                    isActive ? "text-white/85" : "text-ink-muted"
                  }`}
                >
                  {option.count}
                </span>
              </button>
            );
          })}
        </div>
      </details>

      {/* Colour */}
      <details open className="group py-5">
        <summary className="flex cursor-pointer list-none items-center justify-between text-[11px] font-bold uppercase tracking-[0.16em] text-eggplant focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-eggplant [&::-webkit-details-marker]:hidden">
          <span>Colour</span>
          <span
            aria-hidden="true"
            className="text-[14px] font-normal text-ink-muted transition-transform duration-200 group-open:rotate-45"
          >
            +
          </span>
        </summary>
        <ul className="mt-3.5 space-y-1">
          {facets.colours.map((option) => {
            const isActive =
              filters.colour?.some(
                (entry) => entry.toLowerCase() === option.value.toLowerCase(),
              ) ?? false;
            return (
              <li key={option.value}>
                <button
                  type="button"
                  aria-pressed={isActive}
                  onClick={() =>
                    onUpdate({
                      colour: toggleArrayValue(filters.colour, option.value),
                    })
                  }
                  className={`flex min-h-[36px] w-full items-center justify-between rounded-sm px-1.5 py-1 text-left text-[13px] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-eggplant ${
                    isActive
                      ? "bg-butter/45 font-semibold text-eggplant"
                      : "text-espresso hover:bg-butter/25"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <span
                      aria-hidden="true"
                      className={`h-4 w-4 shrink-0 rounded-full border ${
                        isActive
                          ? "border-eggplant ring-1 ring-eggplant ring-offset-1 ring-offset-cream"
                          : "border-espresso/25"
                      }`}
                      style={{ backgroundColor: option.hex }}
                    />
                    <span>{option.label}</span>
                  </span>
                  <span className="text-[11px] text-ink-muted tabular-nums">
                    {option.count}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </details>

      {/* Fit / Cut */}
      <details open className="group py-5">
        <summary className="flex cursor-pointer list-none items-center justify-between text-[11px] font-bold uppercase tracking-[0.16em] text-eggplant focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-eggplant [&::-webkit-details-marker]:hidden">
          <span>Fit</span>
          <span
            aria-hidden="true"
            className="text-[14px] font-normal text-ink-muted transition-transform duration-200 group-open:rotate-45"
          >
            +
          </span>
        </summary>
        <div className="mt-3.5 flex flex-wrap gap-2">
          {facets.fits.map((option) => {
            const isActive = filters.fit?.includes(option.value) ?? false;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={isActive}
                onClick={() =>
                  onUpdate({
                    fit: toggleArrayValue(filters.fit, option.value),
                  })
                }
                className={`min-h-[34px] rounded-full border px-3 py-1 text-[11px] font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-eggplant ${
                  isActive
                    ? "border-raspberry bg-raspberry text-white"
                    : "border-border-strong bg-surface text-espresso hover:border-eggplant hover:text-eggplant"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </details>

      {/* Occasion */}
      <details open className="group py-5 last:pb-0">
        <summary className="flex cursor-pointer list-none items-center justify-between text-[11px] font-bold uppercase tracking-[0.16em] text-eggplant focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-eggplant [&::-webkit-details-marker]:hidden">
          <span>Occasion</span>
          <span
            aria-hidden="true"
            className="text-[14px] font-normal text-ink-muted transition-transform duration-200 group-open:rotate-45"
          >
            +
          </span>
        </summary>
        <div className="mt-3.5 flex flex-wrap gap-2">
          {facets.occasions.map((option) => {
            const isActive = filters.occasion?.includes(option.value) ?? false;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={isActive}
                onClick={() =>
                  onUpdate({
                    occasion: toggleArrayValue(filters.occasion, option.value),
                  })
                }
                className={`min-h-[34px] rounded-full border px-3 py-1 text-[11px] font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-eggplant ${
                  isActive
                    ? "border-raspberry bg-raspberry text-white"
                    : "border-border-strong bg-surface text-espresso hover:border-eggplant hover:text-eggplant"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </details>
    </div>
  );
}

export function CataloguePage({ initialProducts, facets }: CataloguePageProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [wishlistedIds, setWishlistedIds] = useState<string[]>([]);
  const [wishlistNotice, setWishlistNotice] = useState<string | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [draftFilters, setDraftFilters] = useState<CatalogueFilters>({});

  const headingId = useId();
  const searchInputId = useId();
  const sortSelectId = useId();
  const desktopFilterIdPrefix = useId();
  const mobileFilterIdPrefix = useId();
  const drawerId = useId();
  const drawerTitleId = useId();

  const searchInputRef = useRef<HTMLInputElement>(null);
  const mobileFilterTriggerRef = useRef<HTMLButtonElement>(null);
  const drawerCloseRef = useRef<HTMLButtonElement>(null);
  const drawerPanelRef = useRef<HTMLDivElement>(null);

  const searchParamsKey = searchParams.toString();

  // Derive active filters directly from the URL (single source of truth).
  const activeFilters = useMemo(
    () => parseCatalogueSearchParams(new URLSearchParams(searchParamsKey)),
    [searchParamsKey],
  );

  // Compute filtered/sorted results through the existing pure utility pipeline.
  const catalogueResult = useMemo(
    () => queryCatalogue(initialProducts, activeFilters),
    [initialProducts, activeFilters],
  );

  const draftPreviewTotal = useMemo(
    () =>
      isDrawerOpen
        ? queryCatalogue(initialProducts, draftFilters).total
        : catalogueResult.total,
    [isDrawerOpen, initialProducts, draftFilters, catalogueResult.total],
  );

  const activeFilterCount = countActiveFilters(activeFilters);

  // Reset transient drawer & notices when route hides under Next.js 16 <Activity>.
  useLayoutEffect(() => {
    return () => {
      setIsDrawerOpen(false);
      setWishlistNotice(null);
    };
  }, []);

  // Scroll lock, focus trap, and Escape handling for mobile filter drawer.
  useEffect(() => {
    if (!isDrawerOpen) return;

    const previousOverflow = document.body.style.overflow;
    const previousModalAttr = document.documentElement.dataset.modalOpen;
    document.body.style.overflow = "hidden";
    document.documentElement.dataset.modalOpen = "true";

    drawerCloseRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setIsDrawerOpen(false);
        mobileFilterTriggerRef.current?.focus();
        return;
      }

      if (event.key === "Tab" && drawerPanelRef.current) {
        const focusable = drawerPanelRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), summary, [tabindex]:not([tabindex="-1"])',
        );
        if (focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      if (previousModalAttr === undefined) {
        delete document.documentElement.dataset.modalOpen;
      } else {
        document.documentElement.dataset.modalOpen = previousModalAttr;
      }
    };
  }, [isDrawerOpen]);

  function commitFilters(next: CatalogueFilters, mode: "push" | "replace" = "push") {
    const normalized = normalizeCatalogueFilters(next);
    const currentParams = new URLSearchParams(searchParamsKey);
    const nextUrl = buildCatalogueUrl(pathname, currentParams, normalized);
    const currentUrl = searchParamsKey ? `${pathname}?${searchParamsKey}` : pathname;

    if (nextUrl === currentUrl) return;

    if (mode === "replace") {
      router.replace(nextUrl, { scroll: false });
    } else {
      router.push(nextUrl, { scroll: false });
    }
  }

  function updateDesktopFilters(patch: Partial<CatalogueFilters>) {
    commitFilters({ ...activeFilters, ...patch });
  }

  function updateDraftFilters(patch: Partial<CatalogueFilters>) {
    setDraftFilters((prev) => normalizeCatalogueFilters({ ...prev, ...patch }));
  }

  function clearAllFilters() {
    commitFilters({ sort: activeFilters.sort });
  }

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const q = searchInputRef.current?.value.trim() || undefined;
    commitFilters({ ...activeFilters, q });
  }

  function handleOpenDrawer() {
    setDraftFilters(activeFilters);
    setIsDrawerOpen(true);
  }

  function handleCloseDrawer() {
    setIsDrawerOpen(false);
    mobileFilterTriggerRef.current?.focus();
  }

  function handleApplyDrawer() {
    setIsDrawerOpen(false);
    commitFilters(draftFilters);
    mobileFilterTriggerRef.current?.focus();
  }

  function handleToggleWishlist(productId: string) {
    const product = initialProducts.find((item) => item.id === productId);
    setWishlistedIds((prev) => {
      const exists = prev.includes(productId);
      if (product) {
        setWishlistNotice(
          exists
            ? `Removed "${product.name}" from session wishlist.`
            : `Saved "${product.name}" to session wishlist.`,
        );
      }
      return exists
        ? prev.filter((id) => id !== productId)
        : [...prev, productId];
    });
  }

  // Build active filter chips for individual removal.
  const activeChips: ActiveChip[] = [];

  if (activeFilters.q) {
    activeChips.push({
      id: "chip-q",
      label: `Search: "${activeFilters.q}"`,
      onRemove: () => updateDesktopFilters({ q: undefined }),
    });
  }

  for (const cat of activeFilters.category ?? []) {
    activeChips.push({
      id: `chip-cat-${cat}`,
      label: CATEGORY_LABELS[cat],
      onRemove: () =>
        updateDesktopFilters({
          category: toggleArrayValue(activeFilters.category, cat),
        }),
    });
  }

  if (
    activeFilters.minPrice !== undefined ||
    activeFilters.maxPrice !== undefined
  ) {
    const priceLabel =
      activeFilters.minPrice !== undefined &&
      activeFilters.maxPrice !== undefined
        ? `${formatInr(activeFilters.minPrice)} – ${formatInr(activeFilters.maxPrice)}`
        : activeFilters.minPrice !== undefined
          ? `From ${formatInr(activeFilters.minPrice)}`
          : `Up to ${formatInr(activeFilters.maxPrice ?? 0)}`;
    activeChips.push({
      id: "chip-price",
      label: priceLabel,
      onRemove: () =>
        updateDesktopFilters({ minPrice: undefined, maxPrice: undefined }),
    });
  }

  for (const sz of activeFilters.size ?? []) {
    activeChips.push({
      id: `chip-size-${sz}`,
      label: `Size: ${sz}`,
      onRemove: () =>
        updateDesktopFilters({
          size: toggleArrayValue(activeFilters.size, sz),
        }),
    });
  }

  for (const col of activeFilters.colour ?? []) {
    activeChips.push({
      id: `chip-colour-${col}`,
      label: col,
      onRemove: () =>
        updateDesktopFilters({
          colour: toggleArrayValue(activeFilters.colour, col),
        }),
    });
  }

  for (const fit of activeFilters.fit ?? []) {
    activeChips.push({
      id: `chip-fit-${fit}`,
      label: `${CUT_LABELS[fit]} fit`,
      onRemove: () =>
        updateDesktopFilters({
          fit: toggleArrayValue(activeFilters.fit, fit),
        }),
    });
  }

  for (const occasion of activeFilters.occasion ?? []) {
    activeChips.push({
      id: `chip-occasion-${occasion}`,
      label: OCCASION_LABELS[occasion],
      onRemove: () =>
        updateDesktopFilters({
          occasion: toggleArrayValue(activeFilters.occasion, occasion),
        }),
    });
  }

  const productCountLabel =
    catalogueResult.total === initialProducts.length
      ? `${catalogueResult.total} ${catalogueResult.total === 1 ? "piece" : "pieces"}`
      : `${catalogueResult.total} of ${initialProducts.length} pieces`;

  return (
    <div className="w-full">
      {/* A. Editorial Header Band */}
      <section
        aria-labelledby={headingId}
        className="surface-grainy-hero border-b border-border-subtle text-espresso"
      >
        <div className="relative z-10 mx-auto w-full max-w-content px-5 pb-10 pt-8 md:px-10 md:pb-12 md:pt-12 lg:px-12 lg:pb-14 lg:pt-14 xl:px-16">
          <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-raspberry-deep md:text-[11px]">
                New Season / Style Edit
              </p>
              <h1
                id={headingId}
                className="mt-2 font-display text-[clamp(2.5rem,6.5vw,5rem)] font-normal leading-[0.94] tracking-[-0.03em] text-eggplant"
              >
                Find your next{" "}
                <em className="italic text-raspberry-deep">favourite.</em>
              </h1>
              <p className="mt-3 max-w-[48ch] text-[14px] leading-[1.6] text-ink-muted md:text-[15px]">
                Explore considered silhouettes, colour-forward tailoring, and
                reimagined heritage wear across all six StyleLab chapters.
              </p>
            </div>

            <div className="flex items-baseline gap-3 border-t border-espresso/15 pt-3 md:flex-col md:items-end md:border-t-0 md:pt-0">
              <p className="text-[12px] font-bold uppercase tracking-[0.12em] text-eggplant tabular-nums">
                {productCountLabel}
              </p>
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
                Sample Preview Catalogue
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Main Catalogue Workspace */}
      <div className="mx-auto w-full max-w-content px-5 pb-20 pt-6 md:px-10 md:pt-8 lg:px-12 lg:pb-24 xl:px-16">
        {/* B. Search & Sorting Toolbar */}
        <div className="flex flex-col gap-4 border-b border-border-subtle pb-5 lg:flex-row lg:items-center lg:justify-between">
          {/* Search Form (keyed to URL q so Back/Forward & Clear reset cleanly without useEffect) */}
          <form
            key={activeFilters.q ?? ""}
            onSubmit={handleSearchSubmit}
            role="search"
            aria-label="Search catalogue"
            className="flex w-full items-center gap-2 border-b border-eggplant/35 pb-2 lg:max-w-[420px]"
          >
            <span className="text-raspberry-deep">
              <SearchIcon />
            </span>
            <label htmlFor={searchInputId} className="sr-only">
              Search products, brands, or tags
            </label>
            <input
              ref={searchInputRef}
              id={searchInputId}
              type="search"
              defaultValue={activeFilters.q ?? ""}
              placeholder="Search silhouettes, brands, tags..."
              className="w-full bg-transparent text-[14px] text-espresso placeholder:text-ink-muted focus-visible:outline-none"
            />
            {activeFilters.q && (
              <button
                type="button"
                onClick={() => updateDesktopFilters({ q: undefined })}
                aria-label="Clear search query"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-butter/50 hover:text-eggplant"
              >
                <CloseIcon />
              </button>
            )}
            <button
              type="submit"
              className="shrink-0 rounded-full bg-eggplant px-4 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-butter transition-colors duration-150 hover:bg-raspberry hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-eggplant"
            >
              Search
            </button>
          </form>

          {/* Controls Cluster: Mobile Filter Trigger + Count + Sort + Clear */}
          <div className="flex flex-wrap items-center justify-between gap-3 lg:justify-end lg:gap-5">
            <div className="flex items-center gap-3">
              <button
                ref={mobileFilterTriggerRef}
                type="button"
                onClick={handleOpenDrawer}
                aria-expanded={isDrawerOpen}
                aria-controls={drawerId}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-eggplant/35 bg-surface px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-eggplant transition-colors duration-150 hover:border-eggplant hover:bg-eggplant hover:text-butter focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-eggplant lg:hidden"
              >
                <FilterIcon />
                <span>Filters</span>
                {activeFilterCount > 0 && (
                  <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-raspberry px-1.5 text-[10px] font-bold text-white tabular-nums">
                    {activeFilterCount}
                  </span>
                )}
              </button>

              <p className="text-[12px] font-semibold text-ink-muted tabular-nums">
                {productCountLabel}
              </p>

              {wishlistedIds.length > 0 && (
                <p className="text-[12px] font-semibold text-raspberry-deep tabular-nums">
                  Saved: {wishlistedIds.length}
                </p>
              )}
            </div>

            <div className="flex items-center gap-3">
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="hidden text-[11px] font-semibold uppercase tracking-[0.12em] text-raspberry-deep underline underline-offset-4 transition-colors hover:text-eggplant lg:inline"
                >
                  Clear all
                </button>
              )}

              <div className="flex items-center gap-2">
                <label
                  htmlFor={sortSelectId}
                  className="hidden text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted sm:inline"
                >
                  Sort
                </label>
                <select
                  id={sortSelectId}
                  value={activeFilters.sort ?? "curated"}
                  onChange={(event) =>
                    commitFilters({
                      ...activeFilters,
                      sort: event.target.value as CatalogueSortOption,
                    })
                  }
                  className="h-10 rounded-full border border-border-strong bg-surface px-4 text-[12px] font-semibold text-eggplant transition-colors hover:border-eggplant focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-eggplant"
                >
                  {CATALOGUE_SORT_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {CATALOGUE_SORT_LABELS[option]}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* E. Active Filter Chips */}
        {activeChips.length > 0 && (
          <div
            aria-label="Active filters"
            className="mt-4 flex flex-wrap items-center gap-2"
          >
            {activeChips.map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={chip.onRemove}
                aria-label={`Remove filter ${chip.label}`}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-raspberry/35 bg-butter/45 px-3 py-1 text-[11px] font-semibold text-eggplant transition-colors duration-150 hover:border-raspberry hover:bg-raspberry hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-eggplant"
              >
                <span>{chip.label}</span>
                <CloseIcon />
              </button>
            ))}

            <button
              type="button"
              onClick={clearAllFilters}
              className="ml-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-raspberry-deep underline underline-offset-4 transition-colors hover:text-eggplant"
            >
              Clear all
            </button>
          </div>
        )}

        {/* Session Wishlist Feedback */}
        {wishlistNotice && (
          <div
            role="status"
            aria-live="polite"
            className="mt-4 flex items-center justify-between gap-4 rounded-card bg-eggplant px-4 py-2.5 text-cream"
          >
            <p className="text-[12px] font-medium">{wishlistNotice}</p>
            <button
              type="button"
              onClick={() => setWishlistNotice(null)}
              aria-label="Dismiss wishlist notification"
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-butter transition-colors hover:text-cream focus-visible:outline-butter"
            >
              <CloseIcon />
            </button>
          </div>
        )}

        {/* Main Split: Desktop Sidebar Filters + Product Grid */}
        <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-[264px_minmax(0,1fr)] lg:gap-12">
          {/* C. Desktop Filter Sidebar */}
          <aside
            aria-label="Filter products"
            className="hidden border-r border-border-subtle pr-8 lg:block"
          >
            <div className="sticky top-[84px]">
              <div className="mb-5 flex items-center justify-between">
                <h2 className="text-[11px] font-bold uppercase tracking-[0.18em] text-eggplant">
                  Filters
                  {activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
                </h2>
                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="text-[11px] font-semibold text-raspberry-deep underline underline-offset-4 transition-colors hover:text-eggplant"
                  >
                    Reset
                  </button>
                )}
              </div>

              <FilterControls
                idPrefix={desktopFilterIdPrefix}
                facets={facets}
                filters={activeFilters}
                onUpdate={updateDesktopFilters}
              />
            </div>
          </aside>

          {/* D & F. Reusable ProductGrid with Empty State */}
          <div className="min-w-0">
            <ProductGrid
              products={catalogueResult.items}
              wishlistedIds={wishlistedIds}
              onToggleWishlist={handleToggleWishlist}
              getProductHref={(product) => `/products/${product.slug}`}
              columns={3}
              eagerImageCount={6}
              ariaLabel="StyleLab catalogue products"
              emptyTitle="No pieces match these filters."
              emptyDescription="Try removing one or more filters or clearing your search to view all available sample styles."
              emptyAction={
                <PillButton variant="primary" onClick={clearAllFilters}>
                  Clear All Filters
                </PillButton>
              }
            />
          </div>
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {isDrawerOpen && (
        <div
          id={drawerId}
          role="dialog"
          aria-modal="true"
          aria-labelledby={drawerTitleId}
          className="fixed inset-0 z-50 lg:hidden"
        >
          <div
            aria-hidden="true"
            onClick={handleCloseDrawer}
            className="fixed inset-0 bg-overlay transition-opacity duration-200"
          />

          <div
            ref={drawerPanelRef}
            className="fixed inset-y-0 right-0 flex w-full max-w-[380px] flex-col bg-cream text-espresso"
          >
            <div className="flex h-[60px] shrink-0 items-center justify-between border-b border-border-subtle px-5">
              <h2
                id={drawerTitleId}
                className="font-poster text-[15px] uppercase tracking-[-0.02em] text-eggplant"
              >
                Filters
                {countActiveFilters(draftFilters) > 0
                  ? ` (${countActiveFilters(draftFilters)})`
                  : ""}
              </h2>
              <button
                ref={drawerCloseRef}
                type="button"
                onClick={handleCloseDrawer}
                aria-label="Close filters"
                className="-mr-2 inline-flex h-11 w-11 items-center justify-center rounded-full text-eggplant transition-colors hover:bg-butter/40 hover:text-raspberry-deep focus-visible:outline-eggplant"
              >
                <CloseIcon />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-5">
              <FilterControls
                idPrefix={mobileFilterIdPrefix}
                facets={facets}
                filters={draftFilters}
                onUpdate={updateDraftFilters}
              />
            </div>

            <div className="flex shrink-0 items-center gap-3 border-t border-border-subtle bg-cream px-5 py-4">
              <PillButton
                variant="secondary"
                onClick={() => setDraftFilters({ sort: activeFilters.sort })}
                className="flex-1"
              >
                Clear All
              </PillButton>
              <PillButton
                variant="primary"
                onClick={handleApplyDrawer}
                className="flex-[1.4]"
              >
                Apply ({draftPreviewTotal})
              </PillButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
