import { AppError } from "@/lib/api/responses";
import type {
  FitProfileInput,
  FitRecommendationDTO,
  FitType,
  ProductDTO,
  ProductSizeDTO,
} from "@/types/domain";

const ESTIMATE_DISCLAIMER =
  "Estimated fit based on a heuristic size-chart match. Check the product measurements for greater confidence.";

const FIT_RANK: Record<FitType, number> = {
  slim: 0,
  regular: 1,
  relaxed: 2,
};

/** Minimum heuristic fit score required before returning a size match. */
const MIN_VIABLE_SCORE = 35;

/** Maximum score gap for surfacing a runner-up alternative size. */
const MAX_ALTERNATIVE_GAP = 20;
const MIN_ALTERNATIVE_SCORE = 40;

interface ScoredSize {
  size: ProductSizeDTO;
  score: number;
  basis: "chest" | "waist_hip" | "waist" | "height_weight";
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function isAvailableSize(size: ProductSizeDTO): boolean {
  return size.isAvailable && size.stockQty > 0;
}

/**
 * Scores a single measurement against a garment size value.
 * Returns a score in `0..95` (capped below 100 because heuristic matches are estimates).
 */
function scoreMeasurementDiff(targetCm: number, sizeCm: number, maxScore = 95): number {
  const diff = Math.abs(targetCm - sizeCm);
  // 0 cm diff -> 95, 3 cm -> 84, 6 cm -> 73, 12 cm -> 51, >= 20 cm -> 21 (below threshold)
  const penalty = diff * 3.7;
  return Math.round(clamp(maxScore - penalty, 0, maxScore));
}

/**
 * Scores a user's numeric value against a size's `[min, max]` recommended band.
 * Distance outside the band is penalized more strongly than offset from center.
 */
function scoreRangeValue(value: number, min: number, max: number): number {
  if (max <= min) {
    return Math.abs(value - min) === 0 ? 1 : 0;
  }
  const halfSpan = (max - min) / 2;
  const center = (min + max) / 2;

  if (value >= min && value <= max) {
    const normalizedOffset = Math.abs(value - center) / halfSpan; // 0..1
    return 1 - normalizedOffset * 0.22; // 0.78..1.0 inside recommended band
  }

  const distanceOutside = value < min ? min - value : value - max;
  const normalizedOutside = distanceOutside / halfSpan;
  return clamp(0.78 - normalizedOutside * 0.55, 0, 0.78);
}

function computeEaseOffsetCm(preferredFit: FitType, productFitType: FitType): number {
  // User preference dominates; garment's inherent cut adjusts slightly so e.g.
  // "relaxed" on a "slim" cut adds a bit more ease than on a "relaxed" cut.
  const userShift = (FIT_RANK[preferredFit] - 1) * 4;
  const garmentCutCompensation = (1 - FIT_RANK[productFitType]) * 1.5;
  return userShift + garmentCutCompensation;
}

function computeRangeFitBias(preferredFit: FitType, productFitType: FitType): number {
  // Positive shifts upward toward a larger size; negative shifts toward a snugger size.
  return (FIT_RANK[preferredFit] - FIT_RANK[productFitType]) * 0.55;
}

function scoreApparelSizes(
  sizes: ProductSizeDTO[],
  product: ProductDTO,
  input: FitProfileInput
): { scored: ScoredSize[]; sufficient: boolean; basisLabel: string } {
  const easeCm = computeEaseOffsetCm(input.preferredFit, product.fitType);
  const rangeBias = computeRangeFitBias(input.preferredFit, product.fitType);

  // 1. Prioritize relevant body measurements when provided & present on size chart.
  if (product.category === "top" && input.chestCm != null) {
    const withChest = sizes.filter((s) => s.chestCm !== null);
    if (withChest.length > 0) {
      const targetChest = input.chestCm + easeCm;
      const scored = withChest.map<ScoredSize>((size) => ({
        size,
        score: scoreMeasurementDiff(targetChest, size.chestCm as number, 95),
        basis: "chest",
      }));
      return { scored, sufficient: true, basisLabel: "chest measurement" };
    }
  }

  if (
    product.category === "bottom" &&
    (input.waistCm != null || input.hipCm != null)
  ) {
    const hasWaistMatch =
      input.waistCm != null && sizes.some((s) => s.waistCm !== null);
    const hasHipMatch =
      input.hipCm != null && sizes.some((s) => s.hipCm !== null);

    if (hasWaistMatch || hasHipMatch) {
      const scored: ScoredSize[] = [];
      for (const size of sizes) {
        const parts: number[] = [];
        const weights: number[] = [];

        if (input.waistCm != null && size.waistCm !== null) {
          parts.push(scoreMeasurementDiff(input.waistCm + easeCm * 0.8, size.waistCm, 95));
          weights.push(0.6);
        }
        if (input.hipCm != null && size.hipCm !== null) {
          parts.push(scoreMeasurementDiff(input.hipCm + easeCm * 0.8, size.hipCm, 95));
          weights.push(0.4);
        }

        if (parts.length > 0) {
          const weightSum = weights.reduce((a, b) => a + b, 0);
          const weighted =
            parts.reduce((acc, val, i) => acc + val * weights[i], 0) / weightSum;
          scored.push({
            size,
            score: Math.round(clamp(weighted, 0, 95)),
            basis: "waist_hip",
          });
        }
      }

      if (scored.length > 0) {
        const basisLabel =
          hasWaistMatch && hasHipMatch
            ? "waist and hip measurements"
            : hasWaistMatch
              ? "waist measurement"
              : "hip measurement";
        return { scored, sufficient: true, basisLabel };
      }
    }
  }

  // 2. Fallback: approximate using height & weight against product size-chart bands.
  const withRanges = sizes.filter(
    (s) =>
      s.recommendedMinHeightCm !== null &&
      s.recommendedMaxHeightCm !== null &&
      s.recommendedMinWeightKg !== null &&
      s.recommendedMaxWeightKg !== null
  );

  if (withRanges.length === 0) {
    throw new AppError(
      422,
      "INSUFFICIENT_SIZE_CHART",
      "This product does not have enough size-chart data to calculate a recommendation."
    );
  }

  // Apply gentle index nudge for preferredFit relative to product cut.
  const sortedByOrder = [...withRanges].sort((a, b) => a.sortOrder - b.sortOrder);
  const rawScored = sortedByOrder.map((size) => {
    const hQuality = scoreRangeValue(
      input.heightCm,
      size.recommendedMinHeightCm as number,
      size.recommendedMaxHeightCm as number
    );
    const wQuality = scoreRangeValue(
      input.weightKg,
      size.recommendedMinWeightKg as number,
      size.recommendedMaxWeightKg as number
    );
    // Weight carries slightly higher signal than height for garment width.
    const combined = wQuality * 0.65 + hQuality * 0.35;
    return { size, combined };
  });

  // Find baseline winner index, then apply deterministic fit preference bias.
  let baseBestIdx = 0;
  for (let i = 1; i < rawScored.length; i++) {
    if (rawScored[i].combined > rawScored[baseBestIdx].combined) {
      baseBestIdx = i;
    }
  }

  const scored = rawScored.map<ScoredSize>((entry, idx) => {
    // Cap height/weight-only heuristic score at 82 to reflect lower certainty.
    let score = entry.combined * 82;
    if (rangeBias !== 0) {
      const distanceFromTargetIdx = Math.abs(idx - (baseBestIdx + rangeBias));
      score += (1 - clamp(distanceFromTargetIdx, 0, 2) * 0.5) * 14 - 4;
    }
    return {
      size: entry.size,
      score: Math.round(clamp(score, 0, 82)),
      basis: "height_weight",
    };
  });

  return {
    scored,
    sufficient: false,
    basisLabel: "height and weight",
  };
}

function compareScoredSizes(a: ScoredSize, b: ScoredSize): number {
  if (b.score !== a.score) return b.score - a.score;
  // Deterministic tie-breaker: prefer closer sortOrder / smaller index only consistently.
  return a.size.sortOrder - b.size.sortOrder;
}

/**
 * Pure, deterministic, category-aware size recommendation engine.
 * Does not log or persist personal measurements.
 */
export function recommendProductSize(
  product: ProductDTO,
  input: FitProfileInput
): FitRecommendationDTO {
  const allSizes = [...product.sizes].sort((a, b) => a.sortOrder - b.sortOrder);
  const availableSizes = allSizes.filter(isAvailableSize);

  if (availableSizes.length === 0) {
    throw new AppError(
      409,
      "NO_AVAILABLE_SIZE",
      "No sizes for this product are currently in stock."
    );
  }

  // Footwear cannot be reliably estimated from height, weight, or torso measurements.
  if (
    product.category === "footwear" ||
    allSizes.every((s) => s.sizeType === "footwear")
  ) {
    throw new AppError(
      422,
      "FOOTWEAR_SIZE_REQUIRES_FOOT_LENGTH",
      "Footwear sizing cannot be reliably estimated from height, weight, or body measurements alone. Please choose your UK size from the size chart."
    );
  }

  // One-size accessories (e.g. bags, watches, earrings, sunglasses, clutches).
  if (
    availableSizes.every(
      (s) => s.sizeType === "one_size" || s.sizeLabel === "FREE"
    )
  ) {
    const oneSize = availableSizes[0];
    return {
      recommendedSize: oneSize.sizeLabel,
      productSizeId: oneSize.id,
      fitScore: 90,
      scoreType: "heuristic",
      alternativeSize: null,
      explanation: "This is a one-size accessory designed to fit most wearers.",
      measurementsSufficient: true,
      disclaimer: ESTIMATE_DISCLAIMER,
    };
  }

  // Waist-sized accessories (e.g. belts).
  if (
    product.category === "accessory" &&
    allSizes.some((s) => s.sizeType === "waist")
  ) {
    if (input.waistCm == null) {
      throw new AppError(
        422,
        "WAIST_MEASUREMENT_REQUIRED",
        "Please provide your waist measurement in cm to recommend a belt size."
      );
    }

    const waistEase =
      input.preferredFit === "slim"
        ? 0
        : input.preferredFit === "regular"
          ? 1
          : 2.5;
    const targetWaist = input.waistCm + waistEase;

    const allScored = allSizes
      .filter((s) => s.waistCm !== null)
      .map<ScoredSize>((size) => ({
        size,
        score: scoreMeasurementDiff(targetWaist, size.waistCm as number, 93),
        basis: "waist",
      }))
      .sort(compareScoredSizes);

    const availableScored = allScored.filter((entry) => isAvailableSize(entry.size));
    const best = availableScored[0];

    if (!best || best.score < MIN_VIABLE_SCORE) {
      throw new AppError(
        422,
        "NO_SUITABLE_SIZE",
        "No available belt size closely matches your waist measurement."
      );
    }

    const runnerUp = availableScored[1];
    const alternativeSize =
      runnerUp &&
      runnerUp.score >= MIN_ALTERNATIVE_SCORE &&
      best.score - runnerUp.score <= MAX_ALTERNATIVE_GAP
        ? runnerUp.size.sizeLabel
        : null;

    const idealOutOfStock =
      allScored[0] && allScored[0].size.id !== best.size.id && !isAvailableSize(allScored[0].size);

    return {
      recommendedSize: best.size.sizeLabel,
      productSizeId: best.size.id,
      fitScore: best.score,
      scoreType: "heuristic",
      alternativeSize,
      explanation: idealOutOfStock
        ? `Based on your waist measurement and ${input.preferredFit}-fit preference. Your closest match (${allScored[0].size.sizeLabel}) is out of stock, so this is the best available size.`
        : `Based on your waist measurement and ${input.preferredFit}-fit preference against this belt's size chart.`,
      measurementsSufficient: true,
      disclaimer: ESTIMATE_DISCLAIMER,
    };
  }

  // Apparel: tops and bottoms.
  const { scored, sufficient, basisLabel } = scoreApparelSizes(
    allSizes,
    product,
    input
  );
  const allRanked = [...scored].sort(compareScoredSizes);
  const availableRanked = allRanked.filter((entry) => isAvailableSize(entry.size));

  const best = availableRanked[0];
  if (!best || best.score < MIN_VIABLE_SCORE) {
    throw new AppError(
      422,
      "NO_SUITABLE_SIZE",
      "No currently available size closely matches the provided measurements. Please check the full size chart."
    );
  }

  const runnerUp = availableRanked[1];
  const alternativeSize =
    runnerUp &&
    runnerUp.score >= MIN_ALTERNATIVE_SCORE &&
    best.score - runnerUp.score <= MAX_ALTERNATIVE_GAP
      ? runnerUp.size.sizeLabel
      : null;

  const ideal = allRanked[0];
  const idealOutOfStock =
    ideal && ideal.size.id !== best.size.id && !isAvailableSize(ideal.size);

  const explanationParts = [
    `Based on the product's size chart, your ${basisLabel}, and your ${input.preferredFit}-fit preference (${product.fitType}-cut item).`,
  ];

  if (!sufficient) {
    const missingHint = product.category === "top" ? "chest" : "waist or hip";
    explanationParts.push(`Add your ${missingHint} measurement for a closer match.`);
  }
  if (idealOutOfStock) {
    explanationParts.push(
      `Your closest match (${ideal.size.sizeLabel}) is currently out of stock, so this is the best available option.`
    );
  }

  return {
    recommendedSize: best.size.sizeLabel,
    productSizeId: best.size.id,
    fitScore: best.score,
    scoreType: "heuristic",
    alternativeSize,
    explanation: explanationParts.join(" "),
    measurementsSufficient: sufficient,
    disclaimer: ESTIMATE_DISCLAIMER,
  };
}
