import { AppError } from "@/lib/api/responses";
import { recommendProductSize } from "@/lib/fit/recommend";
import { fitRecommendRequestSchema } from "@/lib/validators/shared";
import type { FitRecommendationDTO, ProductDTO } from "@/types/domain";

export interface FitProductRepository {
  findPublishedProductById(id: string): Promise<ProductDTO | null>;
}

/**
 * Validates request inputs, loads the published product's size chart, and returns
 * a deterministic heuristic fit recommendation. Never logs personal measurements.
 */
export async function recommendSizeForProduct(
  rawBody: unknown,
  repo: FitProductRepository
): Promise<FitRecommendationDTO> {
  const parsed = fitRecommendRequestSchema.parse(rawBody);
  const product = await repo.findPublishedProductById(parsed.productId);

  if (!product) {
    throw new AppError(
      404,
      "PRODUCT_NOT_FOUND",
      `No published product found for '${parsed.productId}'.`
    );
  }

  return recommendProductSize(product, {
    heightCm: parsed.heightCm,
    weightKg: parsed.weightKg,
    preferredFit: parsed.preferredFit,
    chestCm: parsed.chestCm,
    waistCm: parsed.waistCm,
    hipCm: parsed.hipCm,
  });
}
