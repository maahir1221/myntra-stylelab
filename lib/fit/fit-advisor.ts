/**
 * Deterministic, explainable, privacy-conscious Fit Advisor engine & opt-in
 * browser-local profile store for Myntra StyleLab.
 *
 * Design guarantees:
 * - Zero React imports so the engine runs cleanly inside Node unit tests.
 * - Never sends, logs, or serializes measurements into URLs or external APIs.
 * - Body measurements are compared ONLY against body-measurement charts, or
 *   against garment charts that explicitly define a valid GarmentEaseModel.
 * - Never substitutes missing measurements with zero.
 * - Never recommends unavailable sizes.
 * - Zero arbitrary AI-generated confidence percentages.
 */

import {
  MEASUREMENT_BOUNDS_CM,
  MEASUREMENT_KEYS,
  MEASUREMENT_LABELS,
  UNAVAILABLE_SIZE_CHART_MESSAGE,
  type ChartMeasurementKey,
  type FitPreference,
  type FitProfile,
  type FitProfileMeasurements,
  type FitProfileValidationError,
  type FitProfileValidationResult,
  type MeasurementComparisonDetail,
  type MeasurementKey,
  type MeasurementRange,
  type MeasurementUnit,
  type ProductSizeChart,
  type RecommendationConfidence,
  type SizeChartRow,
  type SizeRecommendationResult,
  type StoredFitProfilePayload,
} from "@/types/fit";
import type { Product } from "@/types/product";

export const FIT_PROFILE_STORAGE_KEY = "myntra-stylelab:fit-profile:v1";
export const CM_PER_INCH = 2.54;

const POSSIBLE_MATCH_MAX_DELTA_CM = 4;
const CLOSE_SIZE_SCORE_MARGIN = 0.45;
const OPTIONAL_WEIGHT = 0.5;
const REQUIRED_WEIGHT = 1;

const FIT_PREFERENCE_TARGET_POSITION: Record<FitPreference, number> = {
  // Position inside a normalized [-1, +1] size interval:
  // +1 = user is near the upper bound of the size (snugger/closer fit -> favours smaller size).
  //  0 = user is near the midpoint (balanced regular fit).
  // -1 = user is near the lower bound of the size (roomier fit -> favours larger size).
  slim: 0.45,
  regular: 0,
  relaxed: -0.45,
};

/* --------------------------------------------------------------------------
   UNIT CONVERSION & ROUNDING
   -------------------------------------------------------------------------- */

function roundToOneDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}

export function cmToInches(cm: number): number {
  return roundToOneDecimal(cm / CM_PER_INCH);
}

export function inchesToCm(inches: number): number {
  return roundToOneDecimal(inches * CM_PER_INCH);
}

export function convertMeasurementValue(
  value: number,
  from: MeasurementUnit,
  to: MeasurementUnit,
): number {
  if (!Number.isFinite(value) || from === to) return value;
  return from === "cm" ? cmToInches(value) : inchesToCm(value);
}

export function toCm(value: number, unit: MeasurementUnit): number {
  return unit === "cm" ? value : value * CM_PER_INCH;
}

export function formatMeasurement(
  valueCm: number,
  unit: MeasurementUnit,
): string {
  const display = unit === "cm" ? roundToOneDecimal(valueCm) : cmToInches(valueCm);
  return `${display} ${unit}`;
}

export function formatMeasurementRange(
  minCm: number,
  maxCm: number,
  unit: MeasurementUnit,
): string {
  const minVal = unit === "cm" ? roundToOneDecimal(minCm) : cmToInches(minCm);
  const maxVal = unit === "cm" ? roundToOneDecimal(maxCm) : cmToInches(maxCm);
  if (minVal === maxVal) return `${minVal} ${unit}`;
  return `${minVal}–${maxVal} ${unit}`;
}

export function convertProfileUnit(
  profile: FitProfile,
  targetUnit: MeasurementUnit,
): FitProfile {
  if (profile.unit === targetUnit) return profile;

  const converted: Record<string, number | undefined> = {};
  for (const key of MEASUREMENT_KEYS) {
    const val = profile.measurements[key];
    if (typeof val === "number" && Number.isFinite(val)) {
      converted[key] = convertMeasurementValue(val, profile.unit, targetUnit);
    }
  }

  return {
    ...profile,
    unit: targetUnit,
    measurements: converted as FitProfileMeasurements,
  };
}

export function normalizeProfileToCm(
  profile: FitProfile,
): Partial<Record<MeasurementKey, number>> {
  const result: Partial<Record<MeasurementKey, number>> = {};
  for (const key of MEASUREMENT_KEYS) {
    const val = profile.measurements[key];
    if (typeof val === "number" && Number.isFinite(val) && val > 0) {
      result[key] = toCm(val, profile.unit);
    }
  }
  return result;
}

/* --------------------------------------------------------------------------
   VALIDATION
   -------------------------------------------------------------------------- */

export function getMeasurementBounds(
  key: MeasurementKey,
  unit: MeasurementUnit,
): MeasurementRange {
  const cmBounds = MEASUREMENT_BOUNDS_CM[key];
  if (unit === "cm") return cmBounds;
  return {
    min: roundToOneDecimal(cmBounds.min / CM_PER_INCH),
    max: roundToOneDecimal(cmBounds.max / CM_PER_INCH),
  };
}

export function validateMeasurementValue(
  key: MeasurementKey,
  value: number | undefined,
  unit: MeasurementUnit,
): string | null {
  if (value === undefined) return null;
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    return `${MEASUREMENT_LABELS[key]} must be a positive number.`;
  }

  const cmVal = toCm(value, unit);
  const cmBounds = MEASUREMENT_BOUNDS_CM[key];
  // Small epsilon avoids rejecting values right at a rounded inch boundary.
  const epsilon = unit === "in" ? 0.25 : 0;

  if (cmVal < cmBounds.min - epsilon || cmVal > cmBounds.max + epsilon) {
    const displayBounds = getMeasurementBounds(key, unit);
    return `${MEASUREMENT_LABELS[key]} must be between ${displayBounds.min} and ${displayBounds.max} ${unit}.`;
  }

  return null;
}

export function validateFitProfile(
  profile: FitProfile,
): FitProfileValidationResult {
  const errors: Partial<Record<MeasurementKey, string>> = {};
  const list: FitProfileValidationError[] = [];

  for (const key of MEASUREMENT_KEYS) {
    const raw = profile.measurements[key];
    const message = validateMeasurementValue(key, raw, profile.unit);
    if (message) {
      errors[key] = message;
      list.push({ field: key, message });
    }
  }

  return {
    isValid: list.length === 0,
    errors,
    list,
  };
}

export function hasAnyMeasurement(profile: FitProfile | null): boolean {
  if (!profile) return false;
  return MEASUREMENT_KEYS.some((key) => {
    const value = profile.measurements[key];
    return typeof value === "number" && Number.isFinite(value) && value > 0;
  });
}

/* --------------------------------------------------------------------------
   DETERMINISTIC RECOMMENDATION ENGINE
   -------------------------------------------------------------------------- */

function getEaseRangeCm(
  chart: ProductSizeChart,
  key: ChartMeasurementKey,
): MeasurementRange | null {
  if (!chart.easeModelCm) return null;
  switch (key) {
    case "chest":
      return chart.easeModelCm.chestCm ?? null;
    case "waist":
      return chart.easeModelCm.waistCm ?? null;
    case "hips":
      return chart.easeModelCm.hipsCm ?? null;
    case "inseam":
      return chart.easeModelCm.inseamCm ?? null;
    case "length":
      return null;
  }
}

function getEffectiveBodyRangeCm(
  row: SizeChartRow,
  key: ChartMeasurementKey,
  chart: ProductSizeChart,
): { chartRange: MeasurementRange; effectiveRange: MeasurementRange } | null {
  const rawRange = row[key];
  if (
    !rawRange ||
    !Number.isFinite(rawRange.min) ||
    !Number.isFinite(rawRange.max) ||
    rawRange.min <= 0 ||
    rawRange.max < rawRange.min
  ) {
    return null;
  }

  const chartRange: MeasurementRange = {
    min: toCm(rawRange.min, chart.unit),
    max: toCm(rawRange.max, chart.unit),
  };

  if (chart.measurementType === "body") {
    return { chartRange, effectiveRange: chartRange };
  }

  const ease = getEaseRangeCm(chart, key);
  if (
    !ease ||
    !Number.isFinite(ease.min) ||
    !Number.isFinite(ease.max) ||
    ease.max < ease.min
  ) {
    return null;
  }

  // Garment size = body size + ease -> implied body range = [garmentMin - easeMax, garmentMax - easeMin].
  const effectiveMin = chartRange.min - ease.max;
  const effectiveMax = chartRange.max - ease.min;
  if (effectiveMin <= 0 || effectiveMax < effectiveMin) {
    return null;
  }

  return {
    chartRange,
    effectiveRange: { min: effectiveMin, max: effectiveMax },
  };
}

function isProfileMeasurementKey(
  key: ChartMeasurementKey,
): key is Exclude<MeasurementKey, "height"> {
  return key === "chest" || key === "waist" || key === "hips" || key === "inseam";
}

function buildUnavailableResult(
  explanation: string,
  chart?: ProductSizeChart,
  limitations: readonly string[] = [],
): SizeRecommendationResult {
  return {
    recommendedSize: null,
    alternativeSizes: [],
    confidence: "no-reliable-recommendation",
    explanation,
    matchedMeasurements: [],
    outOfRangeMeasurements: [],
    missingRequiredMeasurements: [],
    unavailableSizesSkipped: [],
    limitations,
    ...(chart
      ? {
          chartSourceLabel: chart.sourceLabel,
          chartMeasurementType: chart.measurementType,
        }
      : {}),
    isIllustrativeChart: chart ? !chart.isVerified : false,
    isEstimate: true,
  };
}

interface ScoredCandidate {
  readonly row: SizeChartRow;
  readonly details: readonly MeasurementComparisonDetail[];
  readonly requiredDetails: readonly MeasurementComparisonDetail[];
  readonly optionalDetails: readonly MeasurementComparisonDetail[];
  readonly matched: readonly MeasurementComparisonDetail[];
  readonly outOfRange: readonly MeasurementComparisonDetail[];
  readonly maxRequiredDeltaCm: number;
  readonly maxOptionalDeltaCm: number;
  readonly score: number;
  readonly avgNormalizedPos: number;
}

function scoreRow(
  row: SizeChartRow,
  chart: ProductSizeChart,
  profileCm: Partial<Record<MeasurementKey, number>>,
  fitPreference: FitPreference,
  requiredKeys: readonly ChartMeasurementKey[],
  providedOptionalKeys: readonly ChartMeasurementKey[],
): ScoredCandidate | null {
  const details: MeasurementComparisonDetail[] = [];
  const requiredDetails: MeasurementComparisonDetail[] = [];
  const optionalDetails: MeasurementComparisonDetail[] = [];
  const matched: MeasurementComparisonDetail[] = [];
  const outOfRange: MeasurementComparisonDetail[] = [];

  const targetPos = FIT_PREFERENCE_TARGET_POSITION[fitPreference];
  let penalty = 0;
  let maxRequiredDeltaCm = 0;
  let maxOptionalDeltaCm = 0;
  let posSum = 0;
  let posCount = 0;

  const evaluateKey = (key: ChartMeasurementKey, isRequired: boolean): boolean => {
    if (!isProfileMeasurementKey(key)) return !isRequired;
    const userValueCm = profileCm[key];
    if (userValueCm === undefined || !Number.isFinite(userValueCm)) {
      return !isRequired;
    }

    const ranges = getEffectiveBodyRangeCm(row, key, chart);
    if (!ranges) return !isRequired;

    const { chartRange, effectiveRange } = ranges;
    const mid = (effectiveRange.min + effectiveRange.max) / 2;
    const halfSpan = Math.max((effectiveRange.max - effectiveRange.min) / 2, 1.5);

    let status: MeasurementComparisonDetail["status"] = "in-range";
    let deltaCm = 0;

    if (userValueCm < effectiveRange.min) {
      status = "below-range";
      deltaCm = effectiveRange.min - userValueCm;
    } else if (userValueCm > effectiveRange.max) {
      status = "above-range";
      deltaCm = userValueCm - effectiveRange.max;
    }

    const detail: MeasurementComparisonDetail = {
      key,
      label: MEASUREMENT_LABELS[key],
      userValueCm: roundToOneDecimal(userValueCm),
      chartMinCm: roundToOneDecimal(chartRange.min),
      chartMaxCm: roundToOneDecimal(chartRange.max),
      effectiveMinCm: roundToOneDecimal(effectiveRange.min),
      effectiveMaxCm: roundToOneDecimal(effectiveRange.max),
      status,
      deltaCm: roundToOneDecimal(deltaCm),
    };

    details.push(detail);
    if (isRequired) {
      requiredDetails.push(detail);
      if (deltaCm > maxRequiredDeltaCm) maxRequiredDeltaCm = deltaCm;
    } else {
      optionalDetails.push(detail);
      if (deltaCm > maxOptionalDeltaCm) maxOptionalDeltaCm = deltaCm;
    }

    if (status === "in-range") {
      matched.push(detail);
    } else {
      outOfRange.push(detail);
    }

    const weight = isRequired ? REQUIRED_WEIGHT : OPTIONAL_WEIGHT;
    // Normalized position relative to this size's range midpoint.
    const normPos = (userValueCm - mid) / halfSpan;
    posSum += normPos;
    posCount += 1;

    // Out-of-range measurements incur a clear distance penalty so in-range sizes always win.
    const outPenalty = deltaCm > 0 ? 1 + deltaCm / 2 : 0;
    // Slight preference alignment tie-breaker inside/near the interval.
    const preferencePenalty = Math.abs(normPos - targetPos) * 0.25;

    penalty += weight * (outPenalty + preferencePenalty);
    return true;
  };

  for (const key of requiredKeys) {
    if (!evaluateKey(key, true)) return null;
  }

  for (const key of providedOptionalKeys) {
    evaluateKey(key, false);
  }

  if (requiredDetails.length === 0) return null;

  return {
    row,
    details,
    requiredDetails,
    optionalDetails,
    matched,
    outOfRange,
    maxRequiredDeltaCm: roundToOneDecimal(maxRequiredDeltaCm),
    maxOptionalDeltaCm: roundToOneDecimal(maxOptionalDeltaCm),
    score: penalty,
    avgNormalizedPos: posCount > 0 ? posSum / posCount : 0,
  };
}

function buildLimitations(
  chart: ProductSizeChart,
  unavailableSizesSkipped: readonly string[],
  extra: readonly string[] = [],
): readonly string[] {
  const notes: string[] = [];

  if (!chart.isVerified) {
    notes.push(
      "Uses illustrative sample body-measurement data — not official Myntra or brand sizing.",
    );
  }

  if (chart.measurementType === "garment" && chart.easeModelCm) {
    notes.push(`Garment ease model applied: ${chart.easeModelCm.modelNote}`);
  }

  if (unavailableSizesSkipped.length > 0) {
    notes.push(
      `Unavailable size${unavailableSizesSkipped.length > 1 ? "s" : ""} excluded from recommendation: ${unavailableSizesSkipped.join(", ")}.`,
    );
  }

  notes.push(...extra);
  return notes;
}

export function recommendSize(params: {
  readonly profile: FitProfile | null;
  readonly product: Product;
}): SizeRecommendationResult {
  const { profile, product } = params;
  const chart = product.sizeChart;

  if (!chart || chart.rows.length === 0) {
    return buildUnavailableResult(UNAVAILABLE_SIZE_CHART_MESSAGE, chart);
  }

  if (!chart.applicableCategories.includes(product.category)) {
    return buildUnavailableResult(
      "This size chart does not apply to this product category, so a reliable recommendation cannot be generated.",
      chart,
      buildLimitations(chart, []),
    );
  }

  const requiredProfileKeys = chart.requiredMeasurements.filter(
    isProfileMeasurementKey,
  );
  if (requiredProfileKeys.length === 0) {
    return buildUnavailableResult(UNAVAILABLE_SIZE_CHART_MESSAGE, chart);
  }

  // Strictly block direct body-vs-garment comparison when no valid ease model is defined.
  if (chart.measurementType === "garment") {
    const hasAllRequiredEase = requiredProfileKeys.every((key) => {
      const ease = getEaseRangeCm(chart, key);
      return (
        ease !== null &&
        Number.isFinite(ease.min) &&
        Number.isFinite(ease.max) &&
        ease.max >= ease.min
      );
    });

    if (!hasAllRequiredEase) {
      return buildUnavailableResult(
        "Size recommendation unavailable because this product provides garment measurements without a complete body-to-garment ease model. Body measurements are never compared directly to garment measurements.",
        chart,
        buildLimitations(chart, []),
      );
    }
  }

  // Missing profile or missing required measurements -> limited-information (never substitute 0).
  const profileCm = profile ? normalizeProfileToCm(profile) : {};
  const missingRequiredMeasurements: ChartMeasurementKey[] =
    requiredProfileKeys.filter((key) => {
      const value = profileCm[key];
      return value === undefined || !Number.isFinite(value) || value <= 0;
    });

  if (!profile || missingRequiredMeasurements.length > 0) {
    const labels = missingRequiredMeasurements.map((k) => MEASUREMENT_LABELS[k]);
    return {
      recommendedSize: null,
      alternativeSizes: [],
      confidence: "limited-information",
      explanation: profile
        ? `Add your ${labels.join(", ")} measurement${labels.length > 1 ? "s" : ""} to receive a size estimate for this item.`
        : `Enter your ${labels.join(", ")} measurement${labels.length > 1 ? "s" : ""} to compare against this product's chart.`,
      matchedMeasurements: [],
      outOfRangeMeasurements: [],
      missingRequiredMeasurements,
      unavailableSizesSkipped: [],
      limitations: buildLimitations(chart, []),
      chartSourceLabel: chart.sourceLabel,
      chartMeasurementType: chart.measurementType,
      isIllustrativeChart: !chart.isVerified,
      isEstimate: true,
    };
  }

  // Reject out-of-range / invalid user measurements explicitly before matching.
  const validation = validateFitProfile(profile);
  const relevantError = requiredProfileKeys
    .map((key) => validation.errors[key])
    .find((msg): msg is string => Boolean(msg));
  if (relevantError) {
    return buildUnavailableResult(
      relevantError,
      chart,
      buildLimitations(chart, []),
    );
  }

  // Check product availability mapping so unavailable sizes are never recommended.
  const sizeAvailabilityByLabel = new Map<string, Product["sizes"][number]>();
  for (const option of product.sizes) {
    sizeAvailabilityByLabel.set(option.value.trim().toLowerCase(), option);
  }

  const unavailableSizesSkipped: string[] = [];
  const availableRows: SizeChartRow[] = [];

  for (const row of chart.rows) {
    const matchedOption = sizeAvailabilityByLabel.get(
      row.sizeLabel.trim().toLowerCase(),
    );
    if (!matchedOption) continue;
    if (matchedOption.availability === "unavailable") {
      unavailableSizesSkipped.push(matchedOption.value);
      continue;
    }
    availableRows.push({ ...row, sizeLabel: matchedOption.value });
  }

  if (availableRows.length === 0) {
    return buildUnavailableResult(
      "No sizes on this chart are currently available to recommend.",
      chart,
      buildLimitations(chart, unavailableSizesSkipped),
    );
  }

  const providedOptionalKeys = (chart.optionalMeasurements ?? []).filter(
    (key): key is Exclude<MeasurementKey, "height"> =>
      isProfileMeasurementKey(key) &&
      typeof profileCm[key] === "number" &&
      !validation.errors[key],
  );

  // Score every available chart row.
  const scored: ScoredCandidate[] = [];
  for (const row of availableRows) {
    const candidate = scoreRow(
      row,
      chart,
      profileCm,
      profile.fitPreference,
      requiredProfileKeys,
      providedOptionalKeys,
    );
    if (candidate) scored.push(candidate);
  }

  if (scored.length === 0) {
    return buildUnavailableResult(
      UNAVAILABLE_SIZE_CHART_MESSAGE,
      chart,
      buildLimitations(chart, unavailableSizesSkipped),
    );
  }

  scored.sort((a, b) => a.score - b.score);
  const best = scored[0];

  // Also check if an unavailable size would actually have been a strictly better fit.
  let unavailableBestSize: string | null = null;
  if (unavailableSizesSkipped.length > 0) {
    const unavailableCandidates: ScoredCandidate[] = [];
    for (const row of chart.rows) {
      const opt = sizeAvailabilityByLabel.get(row.sizeLabel.trim().toLowerCase());
      if (!opt || opt.availability !== "unavailable") continue;
      const cand = scoreRow(
        { ...row, sizeLabel: opt.value },
        chart,
        profileCm,
        profile.fitPreference,
        requiredProfileKeys,
        providedOptionalKeys,
      );
      if (cand) unavailableCandidates.push(cand);
    }
    unavailableCandidates.sort((a, b) => a.score - b.score);
    if (
      unavailableCandidates.length > 0 &&
      unavailableCandidates[0].maxRequiredDeltaCm === 0 &&
      unavailableCandidates[0].score + 0.35 < best.score
    ) {
      unavailableBestSize = unavailableCandidates[0].row.sizeLabel;
    }
  }

  // Classify confidence deterministically without arbitrary percentages.
  let confidence: RecommendationConfidence;
  if (best.maxRequiredDeltaCm > POSSIBLE_MATCH_MAX_DELTA_CM) {
    return {
      recommendedSize: null,
      alternativeSizes: [],
      confidence: "no-reliable-recommendation",
      explanation: `Your measurements fall outside the available size chart range by up to ${formatMeasurement(best.maxRequiredDeltaCm, profile.unit)}. The closest available size is ${best.row.sizeLabel}, but it may not fit as intended.`,
      matchedMeasurements: best.matched,
      outOfRangeMeasurements: best.outOfRange,
      missingRequiredMeasurements: [],
      unavailableSizesSkipped,
      limitations: buildLimitations(
        chart,
        unavailableSizesSkipped,
        unavailableBestSize
          ? [`Size ${unavailableBestSize} would have matched closer but is currently unavailable.`]
          : [],
      ),
      chartSourceLabel: chart.sourceLabel,
      chartMeasurementType: chart.measurementType,
      isIllustrativeChart: !chart.isVerified,
      isEstimate: true,
    };
  }

  const allRequiredMatched = best.maxRequiredDeltaCm === 0;
  const optionalAllClean = best.maxOptionalDeltaCm <= 0;

  if (allRequiredMatched && optionalAllClean && !unavailableBestSize) {
    confidence = "good-match";
  } else {
    confidence = "possible-match";
  }

  // Identify close alternative sizes & explain trade-offs transparently.
  // Any second size where ALL required measurements are also in-range represents
  // a genuine overlap zone where fit preference decides between closer vs roomier.
  const closeAlternatives = scored
    .slice(1)
    .filter(
      (candidate) =>
        (candidate.maxRequiredDeltaCm === 0 && allRequiredMatched) ||
        (candidate.maxRequiredDeltaCm <= POSSIBLE_MATCH_MAX_DELTA_CM &&
          candidate.score - best.score <= CLOSE_SIZE_SCORE_MARGIN),
    )
    .map((candidate) => candidate.row.sizeLabel);

  const extraLimitations: string[] = [];
  if (unavailableBestSize) {
    extraLimitations.push(
      `Size ${unavailableBestSize} matched closer on the chart but is unavailable, so ${best.row.sizeLabel} is shown as the closest available option.`,
    );
  }
  if (best.outOfRange.length > 0 && best.matched.length > 0) {
    extraLimitations.push(
      "Your measurements span slightly different sizes on this chart. Consider your preferred fit where the piece is most structured.",
    );
  }

  let explanation: string;
  if (allRequiredMatched) {
    const matchedLabels = best.matched.map((m) => m.label.toLowerCase()).join(", ");
    explanation = `${best.row.sizeLabel} covers your ${matchedLabels} within the chart's range, aligned with a ${profile.fitPreference} fit preference.`;
  } else {
    const outLabels = best.outOfRange
      .map(
        (m) =>
          `${m.label.toLowerCase()} (${formatMeasurement(m.deltaCm, profile.unit)} ${m.status === "above-range" ? "above" : "below"} range)`,
      )
      .join(" and ");
    explanation = `${best.row.sizeLabel} is the closest available size, though your ${outLabels}.`;
  }

  let tradeOffNote: string | undefined;
  if (closeAlternatives.length > 0) {
    const alt = closeAlternatives[0];
    const bestIdx = availableRows.findIndex(
      (r) => r.sizeLabel === best.row.sizeLabel,
    );
    const altIdx = availableRows.findIndex((r) => r.sizeLabel === alt);
    if (altIdx > bestIdx) {
      tradeOffNote = `Between ${best.row.sizeLabel} and ${alt}: choose ${best.row.sizeLabel} for a closer fit, or ${alt} for extra room and layering ease.`;
    } else if (altIdx >= 0) {
      tradeOffNote = `Between ${alt} and ${best.row.sizeLabel}: choose ${best.row.sizeLabel} for a more relaxed feel, or ${alt} for a closer silhouette.`;
    } else {
      tradeOffNote = `${alt} is also close on this chart — compare the matched measurements below to choose your preferred ease.`;
    }
  }

  return {
    recommendedSize: best.row.sizeLabel,
    alternativeSizes: closeAlternatives,
    confidence,
    explanation,
    ...(tradeOffNote ? { tradeOffNote } : {}),
    matchedMeasurements: best.matched,
    outOfRangeMeasurements: best.outOfRange,
    missingRequiredMeasurements: [],
    unavailableSizesSkipped,
    limitations: buildLimitations(chart, unavailableSizesSkipped, extraLimitations),
    chartSourceLabel: chart.sourceLabel,
    chartMeasurementType: chart.measurementType,
    isIllustrativeChart: !chart.isVerified,
    isEstimate: true,
  };
}

/* --------------------------------------------------------------------------
   OPT-IN BROWSER-LOCAL FIT PROFILE STORE (useSyncExternalStore compatible)
   -------------------------------------------------------------------------- */

const listeners = new Set<() => void>();
let memoryProfile: FitProfile | null = null;
let storageHydrated = false;
let lastRawStorage: string | null | undefined = undefined;
let storageListenerAttached = false;

function emitProfileChange() {
  for (const listener of listeners) {
    listener();
  }
}

function sanitizeNumber(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) && value > 0
    ? value
    : undefined;
}

function sanitizeFitProfile(raw: unknown): FitProfile | null {
  if (!raw || typeof raw !== "object") return null;
  const candidate = raw as Record<string, unknown>;

  const unit: MeasurementUnit =
    candidate.unit === "in" ? "in" : candidate.unit === "cm" ? "cm" : "cm";
  const fitPreference: FitPreference =
    candidate.fitPreference === "slim" ||
    candidate.fitPreference === "regular" ||
    candidate.fitPreference === "relaxed"
      ? candidate.fitPreference
      : "regular";

  const rawMeas =
    candidate.measurements && typeof candidate.measurements === "object"
      ? (candidate.measurements as Record<string, unknown>)
      : {};

  const measurements: FitProfileMeasurements = {
    ...(sanitizeNumber(rawMeas.chest) !== undefined
      ? { chest: sanitizeNumber(rawMeas.chest) }
      : {}),
    ...(sanitizeNumber(rawMeas.waist) !== undefined
      ? { waist: sanitizeNumber(rawMeas.waist) }
      : {}),
    ...(sanitizeNumber(rawMeas.hips) !== undefined
      ? { hips: sanitizeNumber(rawMeas.hips) }
      : {}),
    ...(sanitizeNumber(rawMeas.height) !== undefined
      ? { height: sanitizeNumber(rawMeas.height) }
      : {}),
    ...(sanitizeNumber(rawMeas.inseam) !== undefined
      ? { inseam: sanitizeNumber(rawMeas.inseam) }
      : {}),
  };

  const profile: FitProfile = {
    unit,
    measurements,
    fitPreference,
    rememberOnDevice: candidate.rememberOnDevice === true,
    ...(typeof candidate.updatedAt === "string"
      ? { updatedAt: candidate.updatedAt }
      : {}),
  };

  if (!validateFitProfile(profile).isValid) return null;
  return profile;
}

export function parseStoredFitProfile(raw: string | null): FitProfile | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    const payload = parsed as Partial<StoredFitProfilePayload>;
    if (payload.version !== 1) return null;
    const profile = sanitizeFitProfile(payload.profile);
    if (!profile || !profile.rememberOnDevice) return null;
    return profile;
  } catch {
    return null;
  }
}

export function readFitProfileSnapshot(): FitProfile | null {
  if (typeof window === "undefined") {
    return null;
  }

  // If user is working with an unsaved session-only profile in memory, preserve it
  // across client-side navigations without writing to localStorage.
  if (storageHydrated && memoryProfile && !memoryProfile.rememberOnDevice) {
    return memoryProfile;
  }

  try {
    const raw = window.localStorage.getItem(FIT_PROFILE_STORAGE_KEY);
    if (raw === lastRawStorage && storageHydrated) {
      return memoryProfile;
    }
    lastRawStorage = raw;
    storageHydrated = true;
    memoryProfile = parseStoredFitProfile(raw);
    return memoryProfile;
  } catch {
    storageHydrated = true;
    return memoryProfile;
  }
}

export function getFitProfileServerSnapshot(): FitProfile | null {
  return null;
}

export function saveFitProfile(profile: FitProfile): void {
  const cleaned: FitProfile = {
    ...profile,
    updatedAt: new Date().toISOString(),
  };

  storageHydrated = true;
  memoryProfile = cleaned;

  if (typeof window !== "undefined") {
    try {
      if (cleaned.rememberOnDevice) {
        const payload: StoredFitProfilePayload = {
          version: 1,
          profile: cleaned,
        };
        const serialized = JSON.stringify(payload);
        window.localStorage.setItem(FIT_PROFILE_STORAGE_KEY, serialized);
        lastRawStorage = serialized;
      } else {
        window.localStorage.removeItem(FIT_PROFILE_STORAGE_KEY);
        lastRawStorage = null;
      }
    } catch {
      // Storage may be unavailable in restricted browsing modes; keep in memory only.
      lastRawStorage = undefined;
    }
  }

  emitProfileChange();
}

export function clearFitProfile(): void {
  storageHydrated = true;
  memoryProfile = null;

  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(FIT_PROFILE_STORAGE_KEY);
      lastRawStorage = null;
    } catch {
      lastRawStorage = undefined;
    }
  }

  emitProfileChange();
}

function handleProfileStorageEvent(event: StorageEvent) {
  if (event.key !== FIT_PROFILE_STORAGE_KEY && event.key !== null) return;
  lastRawStorage = undefined;
  storageHydrated = false;
  readFitProfileSnapshot();
  emitProfileChange();
}

export function subscribeFitProfile(listener: () => void): () => void {
  listeners.add(listener);

  if (typeof window !== "undefined" && !storageListenerAttached) {
    window.addEventListener("storage", handleProfileStorageEvent);
    storageListenerAttached = true;
  }

  return () => {
    listeners.delete(listener);
    if (
      listeners.size === 0 &&
      typeof window !== "undefined" &&
      storageListenerAttached
    ) {
      window.removeEventListener("storage", handleProfileStorageEvent);
      storageListenerAttached = false;
    }
  };
}
