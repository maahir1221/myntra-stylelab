import {
  CANONICAL_CATEGORY_IDS,
  CATALOGUE_SORT_OPTIONS,
  CATEGORY_LABELS,
  CUT_LABELS,
  OCCASION_LABELS,
  type CatalogueFacets,
  type CatalogueFilters,
  type CatalogueQueryResult,
  type CatalogueSortOption,
  type CategoryId,
  type ColourFacetOption,
  type FacetOption,
  type Product,
  type ProductCut,
  type ProductOccasion,
} from "@/types/product";

const CATEGORY_SET = new Set<string>(CANONICAL_CATEGORY_IDS);
const SORT_SET = new Set<string>(CATALOGUE_SORT_OPTIONS);
const CUT_SET = new Set<string>(Object.keys(CUT_LABELS));
const OCCASION_SET = new Set<string>(Object.keys(OCCASION_LABELS));

const SIZE_SORT_ORDER = new Map<string, number>([
  ["XXS", 1],
  ["XS", 2],
  ["S", 3],
  ["M", 4],
  ["L", 5],
  ["XL", 6],
  ["XXL", 7],
  ["UK 4", 20],
  ["UK 5", 21],
  ["UK 6", 22],
  ["UK 7", 23],
  ["UK 8", 24],
  ["UK 9", 25],
  ["UK 10", 26],
  ["UK 11", 27],
  ["Free Size", 40],
  ["One Size", 41],
  ["Standard", 42],
]);

export type RawSearchParamsInput =
  | URLSearchParams
  | string
  | Record<string, string | string[] | undefined>;

function normalizeText(value: string): string {
  return value.trim().toLowerCase();
}

function dedupeStrings(values: readonly string[] | undefined): string[] {
  if (!values || values.length === 0) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of values) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(trimmed);
  }
  return result;
}

function parseNonNegativeNumber(raw: string | undefined): number | undefined {
  if (raw === undefined) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < 0) return undefined;
  return parsed;
}

function getAllParamValues(
  source: URLSearchParams,
  key: string,
): string[] {
  return source
    .getAll(key)
    .flatMap((entry) => entry.split(","))
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function toUrlSearchParams(input: RawSearchParamsInput): URLSearchParams {
  if (input instanceof URLSearchParams) {
    return input;
  }
  if (typeof input === "string") {
    return new URLSearchParams(input.startsWith("?") ? input.slice(1) : input);
  }
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(input)) {
    if (value === undefined) continue;
    if (Array.isArray(value)) {
      for (const item of value) {
        if (typeof item === "string") params.append(key, item);
      }
    } else if (typeof value === "string") {
      params.append(key, value);
    }
  }
  return params;
}

/**
 * Normalizes a `CatalogueFilters` object by trimming strings, deduplicating
 * multi-select arrays, dropping invalid values, and ensuring `minPrice <= maxPrice`.
 */
export function normalizeCatalogueFilters(
  filters: CatalogueFilters = {},
): CatalogueFilters {
  const q = filters.q?.trim() || undefined;

  const category = filters.category
    ?.map((c) => c.trim().toLowerCase())
    .filter((c): c is CategoryId => CATEGORY_SET.has(c));
  const uniqueCategory =
    category && category.length > 0 ? Array.from(new Set(category)) : undefined;

  let minPrice =
    typeof filters.minPrice === "number" &&
    Number.isFinite(filters.minPrice) &&
    filters.minPrice >= 0
      ? filters.minPrice
      : undefined;
  let maxPrice =
    typeof filters.maxPrice === "number" &&
    Number.isFinite(filters.maxPrice) &&
    filters.maxPrice >= 0
      ? filters.maxPrice
      : undefined;

  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
    [minPrice, maxPrice] = [maxPrice, minPrice];
  }

  const sizeList = dedupeStrings(filters.size);
  const size = sizeList.length > 0 ? sizeList : undefined;

  const colourList = dedupeStrings(filters.colour);
  const colour = colourList.length > 0 ? colourList : undefined;

  const fit = filters.fit
    ?.map((f) => f.trim().toLowerCase())
    .filter((f): f is ProductCut => CUT_SET.has(f));
  const uniqueFit = fit && fit.length > 0 ? Array.from(new Set(fit)) : undefined;

  const occasion = filters.occasion
    ?.map((o) => o.trim().toLowerCase())
    .filter((o): o is ProductOccasion => OCCASION_SET.has(o));
  const uniqueOccasion =
    occasion && occasion.length > 0 ? Array.from(new Set(occasion)) : undefined;

  const sort: CatalogueSortOption =
    filters.sort && SORT_SET.has(filters.sort) ? filters.sort : "curated";

  return {
    ...(q ? { q } : {}),
    ...(uniqueCategory ? { category: uniqueCategory } : {}),
    ...(minPrice !== undefined ? { minPrice } : {}),
    ...(maxPrice !== undefined ? { maxPrice } : {}),
    ...(size ? { size } : {}),
    ...(colour ? { colour } : {}),
    ...(uniqueFit ? { fit: uniqueFit } : {}),
    ...(uniqueOccasion ? { occasion: uniqueOccasion } : {}),
    sort,
  };
}

/**
 * Case-insensitive search across product name, brand, category, categoryLabel,
 * and tags. Empty/whitespace queries return a shallow copy of `products`.
 */
export function searchProducts(
  products: readonly Product[],
  query: string | undefined,
): Product[] {
  const normalized = query ? normalizeText(query) : "";
  if (!normalized) {
    return [...products];
  }

  const terms = normalized.split(/\s+/).filter(Boolean);

  return products.filter((product) => {
    const haystack = [
      product.name,
      product.brand,
      product.category,
      product.categoryLabel,
      ...product.tags,
    ]
      .join(" ")
      .toLowerCase();

    return terms.every((term) => haystack.includes(term));
  });
}

/**
 * Applies combined search and structured filters without mutating the source array.
 * Size filtering matches products where the selected size is `available` or `low-stock`.
 */
export function filterProducts(
  products: readonly Product[],
  filters: CatalogueFilters = {},
): Product[] {
  const applied = normalizeCatalogueFilters(filters);
  const searched = searchProducts(products, applied.q);

  const selectedCategories = applied.category
    ? new Set(applied.category)
    : null;
  const selectedSizes = applied.size
    ? new Set(applied.size.map((s) => s.toLowerCase()))
    : null;
  const selectedColours = applied.colour
    ? new Set(applied.colour.map((c) => c.toLowerCase()))
    : null;
  const selectedFits = applied.fit ? new Set(applied.fit) : null;
  const selectedOccasions = applied.occasion
    ? new Set(applied.occasion)
    : null;

  return searched.filter((product) => {
    if (selectedCategories && !selectedCategories.has(product.category)) {
      return false;
    }

    if (applied.minPrice !== undefined && product.priceInr < applied.minPrice) {
      return false;
    }

    if (applied.maxPrice !== undefined && product.priceInr > applied.maxPrice) {
      return false;
    }

    if (selectedSizes) {
      const hasMatchingAvailableSize = product.sizes.some(
        (opt) =>
          opt.availability !== "unavailable" &&
          selectedSizes.has(opt.value.toLowerCase()),
      );
      if (!hasMatchingAvailableSize) {
        return false;
      }
    }

    if (selectedColours) {
      const hasMatchingColour = product.colours.some((c) =>
        selectedColours.has(c.name.toLowerCase()),
      );
      if (!hasMatchingColour) {
        return false;
      }
    }

    if (selectedFits && !selectedFits.has(product.fitInfo.cut)) {
      return false;
    }

    if (selectedOccasions) {
      const hasMatchingOccasion = product.occasions.some((o) =>
        selectedOccasions.has(o),
      );
      if (!hasMatchingOccasion) {
        return false;
      }
    }

    return true;
  });
}

/**
 * Returns a new sorted array of products according to `sort` without mutating input.
 */
export function sortProducts(
  products: readonly Product[],
  sort: CatalogueSortOption = "curated",
): Product[] {
  const copy = [...products];

  switch (sort) {
    case "price-asc":
      return copy.sort((a, b) => a.priceInr - b.priceInr);
    case "price-desc":
      return copy.sort((a, b) => b.priceInr - a.priceInr);
    case "newest":
      return copy.sort(
        (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt),
      );
    case "popularity":
      return copy.sort((a, b) => b.popularity - a.popularity);
    case "curated":
    default:
      return copy;
  }
}

/**
 * Computes available filter facets and counts from the given product dataset.
 */
export function computeCatalogueFacets(
  products: readonly Product[],
): CatalogueFacets {
  const categoryCounts = new Map<CategoryId, number>();
  const sizeCounts = new Map<string, number>();
  const colourMap = new Map<string, { name: string; hex: string; count: number }>();
  const fitCounts = new Map<ProductCut, number>();
  const occasionCounts = new Map<ProductOccasion, number>();

  let minPrice = Number.POSITIVE_INFINITY;
  let maxPrice = 0;

  for (const product of products) {
    categoryCounts.set(
      product.category,
      (categoryCounts.get(product.category) ?? 0) + 1,
    );

    if (product.priceInr < minPrice) minPrice = product.priceInr;
    if (product.priceInr > maxPrice) maxPrice = product.priceInr;

    const seenProductSizes = new Set<string>();
    for (const sizeOpt of product.sizes) {
      if (sizeOpt.availability === "unavailable") continue;
      if (seenProductSizes.has(sizeOpt.value)) continue;
      seenProductSizes.add(sizeOpt.value);
      sizeCounts.set(sizeOpt.value, (sizeCounts.get(sizeOpt.value) ?? 0) + 1);
    }

    const seenProductColours = new Set<string>();
    for (const colour of product.colours) {
      const key = colour.name.toLowerCase();
      if (seenProductColours.has(key)) continue;
      seenProductColours.add(key);
      const existing = colourMap.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        colourMap.set(key, { name: colour.name, hex: colour.hex, count: 1 });
      }
    }

    fitCounts.set(
      product.fitInfo.cut,
      (fitCounts.get(product.fitInfo.cut) ?? 0) + 1,
    );

    for (const occasion of product.occasions) {
      occasionCounts.set(occasion, (occasionCounts.get(occasion) ?? 0) + 1);
    }
  }

  const categories: FacetOption<CategoryId>[] = CANONICAL_CATEGORY_IDS.filter(
    (id) => (categoryCounts.get(id) ?? 0) > 0,
  ).map((id) => ({
    value: id,
    label: CATEGORY_LABELS[id],
    count: categoryCounts.get(id) ?? 0,
  }));

  const sizes: FacetOption<string>[] = Array.from(sizeCounts.entries())
    .sort(([a], [b]) => {
      const rankA = SIZE_SORT_ORDER.get(a) ?? 100;
      const rankB = SIZE_SORT_ORDER.get(b) ?? 100;
      return rankA !== rankB ? rankA - rankB : a.localeCompare(b);
    })
    .map(([value, count]) => ({ value, label: value, count }));

  const colours: ColourFacetOption[] = Array.from(colourMap.values())
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((entry) => ({
      value: entry.name,
      label: entry.name,
      hex: entry.hex,
      count: entry.count,
    }));

  const fits: FacetOption<ProductCut>[] = Array.from(fitCounts.entries())
    .sort(([a], [b]) => CUT_LABELS[a].localeCompare(CUT_LABELS[b]))
    .map(([value, count]) => ({
      value,
      label: CUT_LABELS[value],
      count,
    }));

  const occasions: FacetOption<ProductOccasion>[] = Array.from(
    occasionCounts.entries(),
  )
    .sort(([a], [b]) => OCCASION_LABELS[a].localeCompare(OCCASION_LABELS[b]))
    .map(([value, count]) => ({
      value,
      label: OCCASION_LABELS[value],
      count,
    }));

  return {
    categories,
    sizes,
    colours,
    fits,
    occasions,
    priceRange: {
      min: Number.isFinite(minPrice) ? minPrice : 0,
      max: Number.isFinite(minPrice) ? maxPrice : 0,
    },
  };
}

/**
 * Pure catalogue query pipeline: normalizes filters, computes full-dataset
 * facets, filters/searches, and returns sorted results.
 */
export function queryCatalogue(
  products: readonly Product[],
  filters: CatalogueFilters = {},
): CatalogueQueryResult {
  const appliedFilters = normalizeCatalogueFilters(filters);
  const filtered = filterProducts(products, appliedFilters);
  const items = sortProducts(filtered, appliedFilters.sort ?? "curated");

  return {
    items,
    total: items.length,
    facets: computeCatalogueFacets(products),
    appliedFilters,
  };
}

/**
 * Safely parses catalogue filters from `URLSearchParams`, a query string, or
 * Next.js `searchParams` record without touching browser globals.
 */
export function parseCatalogueSearchParams(
  input: RawSearchParamsInput,
): CatalogueFilters {
  const params = toUrlSearchParams(input);

  const q = params.get("q")?.trim() || undefined;
  const rawCategories = getAllParamValues(params, "category").map((c) =>
    c.toLowerCase(),
  );
  const category = rawCategories.filter((c): c is CategoryId =>
    CATEGORY_SET.has(c),
  );

  const minPrice = parseNonNegativeNumber(params.get("minPrice") ?? undefined);
  const maxPrice = parseNonNegativeNumber(params.get("maxPrice") ?? undefined);

  const size = getAllParamValues(params, "size");
  const colour = getAllParamValues(params, "colour");

  const fit = getAllParamValues(params, "fit")
    .map((f) => f.toLowerCase())
    .filter((f): f is ProductCut => CUT_SET.has(f));

  const occasion = getAllParamValues(params, "occasion")
    .map((o) => o.toLowerCase())
    .filter((o): o is ProductOccasion => OCCASION_SET.has(o));

  const rawSort = params.get("sort")?.trim().toLowerCase();
  const sort: CatalogueSortOption =
    rawSort && SORT_SET.has(rawSort)
      ? (rawSort as CatalogueSortOption)
      : "curated";

  return normalizeCatalogueFilters({
    q,
    category,
    minPrice,
    maxPrice,
    size,
    colour,
    fit,
    occasion,
    sort,
  });
}

/**
 * Serializes normalized catalogue filters into canonical `URLSearchParams`.
 * Repeats keys for multi-select facets and omits default `sort=curated`.
 */
export function serializeCatalogueSearchParams(
  filters: CatalogueFilters,
): URLSearchParams {
  const normalized = normalizeCatalogueFilters(filters);
  const params = new URLSearchParams();

  if (normalized.q) {
    params.set("q", normalized.q);
  }

  for (const cat of normalized.category ?? []) {
    params.append("category", cat);
  }

  if (normalized.minPrice !== undefined) {
    params.set("minPrice", String(normalized.minPrice));
  }

  if (normalized.maxPrice !== undefined) {
    params.set("maxPrice", String(normalized.maxPrice));
  }

  for (const s of normalized.size ?? []) {
    params.append("size", s);
  }

  for (const c of normalized.colour ?? []) {
    params.append("colour", c);
  }

  for (const f of normalized.fit ?? []) {
    params.append("fit", f);
  }

  for (const o of normalized.occasion ?? []) {
    params.append("occasion", o);
  }

  if (normalized.sort && normalized.sort !== "curated") {
    params.set("sort", normalized.sort);
  }

  return params;
}
