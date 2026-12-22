/**
 * Canonical product & catalogue domain models for Myntra StyleLab.
 *
 * UI components, filters, and product detail views must depend on these types
 * rather than raw mock fixtures or backend-specific database rows.
 */

import type { ProductSizeChart } from "@/types/fit";

export type CategoryId =
  | "women"
  | "men"
  | "accessories"
  | "footwear"
  | "beauty"
  | "ethnic-wear";

export type ProductGender = "women" | "men" | "unisex";

export type ProductCurrency = "INR";

export type ProductImageRole =
  | "primary"
  | "front"
  | "back"
  | "detail"
  | "lifestyle";

export type SizeAvailability = "available" | "low-stock" | "unavailable";

export type ProductAvailability = "in-stock" | "low-stock" | "out-of-stock";

export type ProductCut =
  | "tailored"
  | "regular"
  | "relaxed"
  | "oversized"
  | "structured"
  | "a-line"
  | "draped"
  | "standard";

export type ProductFitBias =
  | "runs-small"
  | "true-to-size"
  | "runs-large"
  | "one-size";

export type ProductOccasion =
  | "everyday"
  | "workwear"
  | "evening"
  | "festive"
  | "streetwear"
  | "resort"
  | "wedding";

export type CatalogueSortOption =
  | "curated"
  | "newest"
  | "price-asc"
  | "price-desc"
  | "popularity";

export interface ProductImage {
  readonly id: string;
  readonly src: string;
  readonly alt: string;
  readonly width: number;
  readonly height: number;
  readonly role: ProductImageRole;
}

export interface ProductSizeOption {
  readonly value: string;
  readonly availability: SizeAvailability;
  readonly stockLabel?: string;
}

export interface ProductColour {
  readonly name: string;
  readonly hex: string;
  readonly variantId?: string;
}

export interface ProductFitInfo {
  readonly cut: ProductCut;
  readonly fitBias: ProductFitBias;
  readonly fabric: string;
  readonly care: string;
  readonly sizeGuideRef: string;
  readonly fitNotes: string;
  readonly returnPolicyNote: string;
}

export interface Product {
  readonly id: string;
  readonly slug: string;
  readonly brand: string;
  readonly name: string;
  readonly description: string;
  readonly category: CategoryId;
  readonly categoryLabel: string;
  readonly gender?: ProductGender;
  readonly priceInr: number;
  readonly originalPriceInr?: number;
  readonly currency: ProductCurrency;
  readonly images: readonly ProductImage[];
  readonly sizes: readonly ProductSizeOption[];
  readonly colours: readonly ProductColour[];
  readonly tags: readonly string[];
  readonly occasions: readonly ProductOccasion[];
  readonly fitInfo: ProductFitInfo;
  readonly sizeChart?: ProductSizeChart;
  readonly availability: ProductAvailability;
  readonly popularity: number;
  readonly createdAt: string;
  readonly isMock: boolean;
}

export interface CatalogueFilters {
  readonly q?: string;
  readonly category?: readonly CategoryId[];
  readonly minPrice?: number;
  readonly maxPrice?: number;
  readonly size?: readonly string[];
  readonly colour?: readonly string[];
  readonly fit?: readonly ProductCut[];
  readonly occasion?: readonly ProductOccasion[];
  readonly sort?: CatalogueSortOption;
}

export interface FacetOption<T extends string = string> {
  readonly value: T;
  readonly label: string;
  readonly count: number;
}

export interface ColourFacetOption extends FacetOption<string> {
  readonly hex: string;
}

export interface PriceBounds {
  readonly min: number;
  readonly max: number;
}

export interface CatalogueFacets {
  readonly categories: readonly FacetOption<CategoryId>[];
  readonly sizes: readonly FacetOption<string>[];
  readonly colours: readonly ColourFacetOption[];
  readonly fits: readonly FacetOption<ProductCut>[];
  readonly occasions: readonly FacetOption<ProductOccasion>[];
  readonly priceRange: PriceBounds;
}

export interface CatalogueQueryResult {
  readonly items: readonly Product[];
  readonly total: number;
  readonly facets: CatalogueFacets;
  readonly appliedFilters: CatalogueFilters;
}

export const CANONICAL_CATEGORY_IDS: readonly CategoryId[] = [
  "women",
  "men",
  "accessories",
  "footwear",
  "beauty",
  "ethnic-wear",
] as const;

export const CATEGORY_LABELS: Record<CategoryId, string> = {
  women: "Women",
  men: "Men",
  accessories: "Accessories",
  footwear: "Footwear",
  beauty: "Beauty",
  "ethnic-wear": "Ethnic Wear",
};

export const CUT_LABELS: Record<ProductCut, string> = {
  tailored: "Tailored",
  regular: "Regular",
  relaxed: "Relaxed",
  oversized: "Oversized",
  structured: "Structured",
  "a-line": "A-Line",
  draped: "Draped",
  standard: "Standard",
};

export const OCCASION_LABELS: Record<ProductOccasion, string> = {
  everyday: "Everyday",
  workwear: "Workwear",
  evening: "Evening",
  festive: "Festive",
  streetwear: "Streetwear",
  resort: "Resort",
  wedding: "Wedding",
};

export const CATALOGUE_SORT_OPTIONS: readonly CatalogueSortOption[] = [
  "curated",
  "newest",
  "price-asc",
  "price-desc",
  "popularity",
] as const;

export const CATALOGUE_SORT_LABELS: Record<CatalogueSortOption, string> = {
  curated: "Curated",
  newest: "Newest",
  "price-asc": "Price: Low to High",
  "price-desc": "Price: High to Low",
  popularity: "Popularity",
};
