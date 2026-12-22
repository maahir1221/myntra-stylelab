import { MOCK_PRODUCTS } from "@/lib/data/mock-products";
import {
  computeCatalogueFacets,
  queryCatalogue,
} from "@/lib/utils/catalogue";
import type {
  CatalogueFacets,
  CatalogueFilters,
  CatalogueQueryResult,
  Product,
} from "@/types/product";

/**
 * Contract for the StyleLab product repository.
 *
 * When the backend API / Supabase schema is finalised, implement this interface
 * with live DTO-to-domain mapping and swap `productRepository` without changing
 * any calling UI component or Server Component.
 */
export interface ProductRepository {
  getCatalogueProducts(
    filters?: CatalogueFilters,
  ): Promise<CatalogueQueryResult>;
  getProductBySlug(slug: string): Promise<Product | null>;
  getRelatedProducts(productId: string, limit?: number): Promise<Product[]>;
  getCatalogueFacets(): Promise<CatalogueFacets>;
}

const mockProductRepository: ProductRepository = {
  async getCatalogueProducts(
    filters: CatalogueFilters = {},
  ): Promise<CatalogueQueryResult> {
    return queryCatalogue(MOCK_PRODUCTS, filters);
  },

  async getProductBySlug(slug: string): Promise<Product | null> {
    const normalized = slug.trim().toLowerCase();
    if (!normalized) return null;
    return (
      MOCK_PRODUCTS.find((product) => product.slug.toLowerCase() === normalized) ??
      null
    );
  },

  async getRelatedProducts(
    productId: string,
    limit = 4,
  ): Promise<Product[]> {
    const target = MOCK_PRODUCTS.find((product) => product.id === productId);
    if (!target || limit <= 0) return [];

    const targetTags = new Set(target.tags.map((t) => t.toLowerCase()));
    const targetOccasions = new Set(target.occasions);

    return MOCK_PRODUCTS.filter((candidate) => candidate.id !== target.id)
      .map((candidate) => {
        let score = 0;
        if (candidate.category === target.category) score += 5;
        if (candidate.gender && candidate.gender === target.gender) score += 1;
        for (const occasion of candidate.occasions) {
          if (targetOccasions.has(occasion)) score += 2;
        }
        for (const tag of candidate.tags) {
          if (targetTags.has(tag.toLowerCase())) score += 1;
        }
        return { candidate, score };
      })
      .sort((a, b) =>
        b.score !== a.score
          ? b.score - a.score
          : b.candidate.popularity - a.candidate.popularity,
      )
      .slice(0, limit)
      .map(({ candidate }) => candidate);
  },

  async getCatalogueFacets(): Promise<CatalogueFacets> {
    return computeCatalogueFacets(MOCK_PRODUCTS);
  },
};

const activeRepository: ProductRepository = mockProductRepository;

export function getCatalogueProducts(
  filters: CatalogueFilters = {},
): Promise<CatalogueQueryResult> {
  return activeRepository.getCatalogueProducts(filters);
}

export function getProductBySlug(slug: string): Promise<Product | null> {
  return activeRepository.getProductBySlug(slug);
}

export function getRelatedProducts(
  productId: string,
  limit = 4,
): Promise<Product[]> {
  return activeRepository.getRelatedProducts(productId, limit);
}

export function getCatalogueFacets(): Promise<CatalogueFacets> {
  return activeRepository.getCatalogueFacets();
}
