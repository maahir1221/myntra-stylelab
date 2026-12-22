import {
  aggregateStoreInsights,
  resolveInsightsDateRange,
  type InsightsDataset,
} from "@/lib/insights/mappers";
import { insightsQuerySchema } from "@/lib/validators/shared";
import type { InsightsFiltersDTO, StoreInsightsDTO } from "@/types/domain";

export interface InsightsRepository {
  loadDataset(range: { fromIso: string; toIso: string }): Promise<InsightsDataset>;
}

const QUERY_KEYS = ["days", "from", "to", "category", "occasion"] as const;

export function parseInsightsSearchParams(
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

export async function getStoreInsights(
  rawParams: Record<string, string | number | undefined>,
  repo: InsightsRepository,
  now: Date = new Date()
): Promise<StoreInsightsDTO> {
  const parsed = insightsQuerySchema.parse(rawParams);
  const range = resolveInsightsDateRange(parsed, now);

  const filters: InsightsFiltersDTO = {
    from: range.fromIso,
    to: range.toIso,
    days: range.days,
    category: parsed.category ?? null,
    occasion: parsed.occasion ?? null,
  };

  const dataset = await repo.loadDataset({
    fromIso: range.fromIso,
    toIso: range.toIso,
  });

  return aggregateStoreInsights(dataset, filters);
}
