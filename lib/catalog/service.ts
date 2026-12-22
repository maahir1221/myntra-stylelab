import { z } from "zod";
import { AppError } from "@/lib/api/responses";
import { productQuerySchema } from "@/lib/validators/shared";
import type { PaginatedResponse, ProductDTO } from "@/types/domain";

export type NormalizedProductQuery = z.infer<typeof productQuerySchema>;

export interface CatalogRepository {
  listPublishedProducts(
    params: NormalizedProductQuery
  ): Promise<{ items: ProductDTO[]; total: number }>;
  findPublishedProductById(id: string): Promise<ProductDTO | null>;
  findPublishedProductBySlug(slug: string): Promise<ProductDTO | null>;
}

const uuidParamSchema = z.uuid();
const slugParamSchema = z
  .string()
  .trim()
  .min(1)
  .max(160)
  .regex(/^[a-z0-9-]+$/);

const QUERY_KEYS = [
  "category",
  "occasion",
  "gender",
  "minPricePaise",
  "maxPricePaise",
  "size",
  "q",
  "sort",
  "page",
  "limit",
] as const;

/**
 * Extracts supported catalogue query parameters from a URLSearchParams object.
 * Treats blank string values as omitted so `?category=&q=` behaves cleanly.
 */
export function parseProductSearchParams(
  searchParams: URLSearchParams
): Record<string, string> {
  const raw: Record<string, string> = {};
  for (const key of QUERY_KEYS) {
    const value = searchParams.get(key);
    if (value !== null && value.trim().length > 0) {
      raw[key] = value.trim();
    }
  }
  return raw;
}

export async function listProducts(
  rawParams: Record<string, string | number | undefined>,
  repo: CatalogRepository
): Promise<PaginatedResponse<ProductDTO>> {
  const parsed = productQuerySchema.parse(rawParams);
  const { items, total } = await repo.listPublishedProducts(parsed);

  return {
    items,
    page: parsed.page,
    limit: parsed.limit,
    total,
  };
}

export async function getProductByIdOrSlug(
  rawIdentifier: string,
  repo: CatalogRepository
): Promise<ProductDTO> {
  const identifier = rawIdentifier.trim();

  if (identifier.length === 0) {
    throw new AppError(400, "INVALID_PRODUCT_ID", "Product identifier is required.");
  }

  let product: ProductDTO | null = null;

  if (uuidParamSchema.safeParse(identifier).success) {
    product = await repo.findPublishedProductById(identifier);
  } else if (slugParamSchema.safeParse(identifier).success) {
    product = await repo.findPublishedProductBySlug(identifier);
  } else {
    throw new AppError(
      400,
      "INVALID_PRODUCT_ID",
      "Product identifier must be a valid UUID or lowercase kebab-case slug."
    );
  }

  if (!product) {
    throw new AppError(
      404,
      "PRODUCT_NOT_FOUND",
      `No published product found for '${identifier}'.`
    );
  }

  return product;
}
