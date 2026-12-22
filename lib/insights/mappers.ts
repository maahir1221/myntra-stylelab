import {
  FEEDBACK_ELIGIBLE_ORDER_STATUSES,
  FIT_RATINGS,
  type FitDistributionBucketDTO,
  type FitRating,
  type InsightsFiltersDTO,
  type InsightsOutfitProductSummaryDTO,
  type MostSavedOutfitInsightDTO,
  type Occasion,
  type OrderStatus,
  type OutfitVisibility,
  type PopularProductInsightDTO,
  type ProductCategory,
  type ReturnReason,
  type ReturnReasonInsightDTO,
  type SizingIssueInsightDTO,
  type StoreInsightsDTO,
} from "@/types/domain";

const COUNTED_ORDER_STATUSES = new Set<OrderStatus>(FEEDBACK_ELIGIBLE_ORDER_STATUSES);

const FIT_RATING_LABELS: Record<FitRating, string> = {
  too_tight: "Too tight",
  slightly_tight: "Slightly tight",
  perfect: "Perfect fit",
  slightly_loose: "Slightly loose",
  too_loose: "Too loose",
};

const RETURN_REASON_LABELS: Record<Exclude<ReturnReason, "none">, string> = {
  size_too_small: "Size too small",
  size_too_large: "Size too large",
  fit_mismatch: "Fit mismatch",
  color_mismatch: "Color mismatch",
  quality_issue: "Quality issue",
  changed_mind: "Changed mind",
  other: "Other",
};

export interface InsightsProductRecord {
  id: string;
  title: string;
  brand: string;
  category: ProductCategory;
  occasion: Occasion;
  imageUrl: string;
}

export interface InsightsOutfitRecord {
  id: string;
  title: string;
  occasion: Occasion | null;
  visibility: OutfitVisibility;
  totalPricePaise: number;
  createdAt: string;
  cartAdditions: number;
  products: InsightsOutfitProductSummaryDTO[];
}

export interface InsightsOrderItemRecord {
  productId: string;
  quantity: number;
  lineTotalPaise: number;
}

export interface InsightsOrderRecord {
  id: string;
  status: OrderStatus;
  totalPaise: number;
  placedAt: string;
  items: InsightsOrderItemRecord[];
}

export interface InsightsFeedbackRecord {
  productId: string;
  fitRating: FitRating;
  isReturnRequested: boolean;
  returnReason: ReturnReason;
  createdAt: string;
}

export interface InsightsDataset {
  products: InsightsProductRecord[];
  outfits: InsightsOutfitRecord[];
  orders: InsightsOrderRecord[];
  feedback: InsightsFeedbackRecord[];
}

function roundPct(count: number, total: number): number | null {
  if (total <= 0) return null;
  return Math.round((count / total) * 1000) / 10;
}

export function resolveInsightsDateRange(
  params: { days?: number; from?: string; to?: string },
  now: Date = new Date()
): { fromIso: string; toIso: string; days: number | null } {
  const hasExplicitBounds = params.from !== undefined || params.to !== undefined;

  if (!hasExplicitBounds) {
    const windowDays = params.days ?? 30;
    const toDate = new Date(now.getTime());
    const fromDate = new Date(now.getTime() - windowDays * 24 * 60 * 60 * 1000);
    return {
      fromIso: fromDate.toISOString(),
      toIso: toDate.toISOString(),
      days: windowDays,
    };
  }

  const defaultFrom = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
  const defaultTo = now.toISOString().slice(0, 10);

  const fromDay = params.from ?? defaultFrom;
  const toDay = params.to ?? defaultTo;

  return {
    fromIso: `${fromDay}T00:00:00.000Z`,
    toIso: `${toDay}T23:59:59.999Z`,
    days: null,
  };
}

function matchesProductFilters(
  product: InsightsProductRecord | undefined,
  category: ProductCategory | null,
  occasion: Occasion | null
): boolean {
  if (!product) return false;
  if (category && product.category !== category) return false;
  if (occasion && product.occasion !== occasion) return false;
  return true;
}

/**
 * Pure aggregation function producing chart-ready Store Insights DTOs.
 * Contains zero PII (no user IDs, emails, shipping details, comments, or body measurements).
 */
export function aggregateStoreInsights(
  dataset: InsightsDataset,
  filters: InsightsFiltersDTO
): StoreInsightsDTO {
  const fromMs = new Date(filters.from).getTime();
  const toMs = new Date(filters.to).getTime();
  const hasProductFilter = filters.category !== null || filters.occasion !== null;

  const productMap = new Map<string, InsightsProductRecord>();
  const filteredProducts: InsightsProductRecord[] = [];
  for (const product of dataset.products) {
    productMap.set(product.id, product);
    if (matchesProductFilters(product, filters.category, filters.occasion)) {
      filteredProducts.push(product);
    }
  }

  const inRange = (iso: string): boolean => {
    const t = new Date(iso).getTime();
    return Number.isFinite(t) && t >= fromMs && t <= toMs;
  };

  // 1. Orders overview & popular products
  let orderCount = 0;
  let confirmedOrderCount = 0;
  let cancelledOrderCount = 0;
  let unitsOrdered = 0;
  let orderValuePaise = 0;

  const productOrders = new Map<
    string,
    { quantityOrdered: number; orderIds: Set<string>; revenuePaise: number }
  >();

  for (const order of dataset.orders) {
    if (!inRange(order.placedAt)) continue;

    const matchingItems = order.items.filter((item) =>
      matchesProductFilters(productMap.get(item.productId), filters.category, filters.occasion)
    );

    if (hasProductFilter && matchingItems.length === 0) {
      continue;
    }

    orderCount += 1;
    if (order.status === "cancelled") {
      cancelledOrderCount += 1;
    }

    if (!COUNTED_ORDER_STATUSES.has(order.status)) {
      continue;
    }

    confirmedOrderCount += 1;
    if (!hasProductFilter) {
      orderValuePaise += order.totalPaise;
    }

    for (const item of matchingItems) {
      unitsOrdered += item.quantity;
      if (hasProductFilter) {
        orderValuePaise += item.lineTotalPaise;
      }

      let bucket = productOrders.get(item.productId);
      if (!bucket) {
        bucket = { quantityOrdered: 0, orderIds: new Set<string>(), revenuePaise: 0 };
        productOrders.set(item.productId, bucket);
      }
      bucket.quantityOrdered += item.quantity;
      bucket.orderIds.add(order.id);
      bucket.revenuePaise += item.lineTotalPaise;
    }
  }

  const popularProducts: PopularProductInsightDTO[] = [];
  for (const [productId, stats] of productOrders.entries()) {
    const product = productMap.get(productId);
    if (!product) continue;
    popularProducts.push({
      productId: product.id,
      title: product.title,
      brand: product.brand,
      category: product.category,
      occasion: product.occasion,
      imageUrl: product.imageUrl,
      quantityOrdered: stats.quantityOrdered,
      orderCount: stats.orderIds.size,
      revenuePaise: stats.revenuePaise,
    });
  }
  popularProducts.sort((a, b) => {
    if (b.quantityOrdered !== a.quantityOrdered) return b.quantityOrdered - a.quantityOrdered;
    if (b.orderCount !== a.orderCount) return b.orderCount - a.orderCount;
    return a.title.localeCompare(b.title);
  });

  // 2. Most saved outfits (anonymized composition count + cart_additions from source_outfit_id)
  const filteredOutfits = dataset.outfits.filter((outfit) => {
    if (!inRange(outfit.createdAt)) return false;
    if (filters.occasion && outfit.occasion !== filters.occasion) return false;
    if (
      filters.category &&
      !outfit.products.some((p) => p.category === filters.category)
    ) {
      return false;
    }
    return true;
  });

  const compositionKey = (outfit: InsightsOutfitRecord): string =>
    outfit.products
      .map((p) => p.productId)
      .sort()
      .join("|");

  const compositionGroups = new Map<
    string,
    {
      representative: InsightsOutfitRecord;
      saveCount: number;
      cartAdditions: number;
    }
  >();

  for (const outfit of filteredOutfits) {
    const key = compositionKey(outfit);
    const existing = compositionGroups.get(key);
    if (!existing) {
      compositionGroups.set(key, {
        representative: outfit,
        saveCount: 1,
        cartAdditions: outfit.cartAdditions,
      });
    } else {
      existing.saveCount += 1;
      existing.cartAdditions += outfit.cartAdditions;
    }
  }

  const mostSavedOutfits: MostSavedOutfitInsightDTO[] = [
    ...compositionGroups.values(),
  ]
    .map((group) => ({
      outfitId: group.representative.id,
      title: group.representative.title,
      occasion: group.representative.occasion,
      visibility: group.representative.visibility,
      saveCount: group.saveCount,
      cartAdditions: group.cartAdditions,
      totalPricePaise: group.representative.totalPricePaise,
      products: group.representative.products,
    }))
    .sort((a, b) => {
      if (b.saveCount !== a.saveCount) return b.saveCount - a.saveCount;
      if (b.cartAdditions !== a.cartAdditions) return b.cartAdditions - a.cartAdditions;
      return a.title.localeCompare(b.title);
    })
    .slice(0, 10);

  // 3. Fit feedback distribution, sizing issues, and return reasons
  const fitCounts: Record<FitRating, number> = {
    too_tight: 0,
    slightly_tight: 0,
    perfect: 0,
    slightly_loose: 0,
    too_loose: 0,
  };

  const returnCounts = new Map<Exclude<ReturnReason, "none">, number>();
  const productFeedback = new Map<
    string,
    {
      feedbackCount: number;
      tightCount: number;
      perfectCount: number;
      looseCount: number;
      returnCount: number;
    }
  >();

  let feedbackCount = 0;
  let returnRequestCount = 0;

  for (const fb of dataset.feedback) {
    if (!inRange(fb.createdAt)) continue;
    const product = productMap.get(fb.productId);
    if (!matchesProductFilters(product, filters.category, filters.occasion)) {
      continue;
    }

    feedbackCount += 1;
    fitCounts[fb.fitRating] += 1;

    let bucket = productFeedback.get(fb.productId);
    if (!bucket) {
      bucket = {
        feedbackCount: 0,
        tightCount: 0,
        perfectCount: 0,
        looseCount: 0,
        returnCount: 0,
      };
      productFeedback.set(fb.productId, bucket);
    }

    bucket.feedbackCount += 1;
    if (fb.fitRating === "too_tight" || fb.fitRating === "slightly_tight") {
      bucket.tightCount += 1;
    } else if (fb.fitRating === "perfect") {
      bucket.perfectCount += 1;
    } else {
      bucket.looseCount += 1;
    }

    if (fb.isReturnRequested) {
      returnRequestCount += 1;
      bucket.returnCount += 1;
      if (fb.returnReason !== "none") {
        returnCounts.set(
          fb.returnReason,
          (returnCounts.get(fb.returnReason) ?? 0) + 1
        );
      }
    }
  }

  // Include matching products even when they have 0 feedback (null percentages, no NaN).
  const sizingIssues: SizingIssueInsightDTO[] = filteredProducts
    .map((product) => {
      const stats = productFeedback.get(product.id) ?? {
        feedbackCount: 0,
        tightCount: 0,
        perfectCount: 0,
        looseCount: 0,
        returnCount: 0,
      };

      return {
        productId: product.id,
        title: product.title,
        brand: product.brand,
        category: product.category,
        occasion: product.occasion,
        feedbackCount: stats.feedbackCount,
        tightCount: stats.tightCount,
        perfectCount: stats.perfectCount,
        looseCount: stats.looseCount,
        returnCount: stats.returnCount,
        tightPct: roundPct(stats.tightCount, stats.feedbackCount),
        perfectPct: roundPct(stats.perfectCount, stats.feedbackCount),
        loosePct: roundPct(stats.looseCount, stats.feedbackCount),
      };
    })
    .sort((a, b) => {
      const aIssues = a.tightCount + a.looseCount;
      const bIssues = b.tightCount + b.looseCount;
      if (b.returnCount !== a.returnCount) return b.returnCount - a.returnCount;
      if (bIssues !== aIssues) return bIssues - aIssues;
      if (b.feedbackCount !== a.feedbackCount) return b.feedbackCount - a.feedbackCount;
      return a.title.localeCompare(b.title);
    });

  const fitDistribution: FitDistributionBucketDTO[] = FIT_RATINGS.map((rating) => ({
    fitRating: rating,
    label: FIT_RATING_LABELS[rating],
    count: fitCounts[rating],
    percentage: roundPct(fitCounts[rating], feedbackCount),
  }));

  const totalCategorizedReturns = [...returnCounts.values()].reduce(
    (sum, c) => sum + c,
    0
  );
  const returnReasons: ReturnReasonInsightDTO[] = [...returnCounts.entries()]
    .map(([returnReason, count]) => ({
      returnReason,
      label: RETURN_REASON_LABELS[returnReason],
      count,
      percentage: roundPct(count, totalCategorizedReturns),
    }))
    .sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      return a.returnReason.localeCompare(b.returnReason);
    });

  return {
    filters,
    overview: {
      orderCount,
      confirmedOrderCount,
      cancelledOrderCount,
      unitsOrdered,
      orderValuePaise,
      orderValueBasis: hasProductFilter ? "matching_order_items" : "order_totals",
      feedbackCount,
      returnRequestCount,
    },
    mostSavedOutfits,
    popularProducts,
    sizingIssues,
    fitDistribution,
    returnReasons,
  };
}
