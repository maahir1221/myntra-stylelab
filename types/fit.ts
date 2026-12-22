/**
 * Domain types for Myntra StyleLab's Size Confidence & Personalised Fit Advisor.
 *
 * All measurements entered by customers stay strictly on-device (session memory
 * or opt-in browser localStorage). Never transmit or embed personal measurements
 * in URLs, query parameters, logs, or analytics payloads.
 */

export type MeasurementUnit = "cm" | "in";

export type FitPreference = "slim" | "regular" | "relaxed";

export type SizeChartMeasurementType = "body" | "garment";

export type CoreMeasurementKey = "chest" | "waist" | "hips";

export type OptionalMeasurementKey = "height" | "inseam";

export type MeasurementKey = CoreMeasurementKey | OptionalMeasurementKey;

export type ChartMeasurementKey = "chest" | "waist" | "hips" | "inseam" | "length";

export type RecommendationConfidence =
  | "good-match"
  | "possible-match"
  | "limited-information"
  | "no-reliable-recommendation";

export type MeasurementComparisonStatus =
  | "in-range"
  | "below-range"
  | "above-range";

export interface MeasurementRange {
  readonly min: number;
  readonly max: number;
}

export interface SizeChartRow {
  readonly sizeLabel: string;
  readonly chest?: MeasurementRange;
  readonly waist?: MeasurementRange;
  readonly hips?: MeasurementRange;
  readonly inseam?: MeasurementRange;
  readonly length?: MeasurementRange;
}

/**
 * Explicit ease model required before comparing user body measurements against
 * a garment-measurement chart. Each range expresses how much larger (in cm) the
 * finished garment is expected to be compared to the wearer's body.
 */
export interface GarmentEaseModel {
  readonly chestCm?: MeasurementRange;
  readonly waistCm?: MeasurementRange;
  readonly hipsCm?: MeasurementRange;
  readonly inseamCm?: MeasurementRange;
  readonly modelNote: string;
}

export interface ProductSizeChart {
  readonly chartId: string;
  readonly measurementType: SizeChartMeasurementType;
  readonly unit: MeasurementUnit;
  readonly sourceLabel: string;
  readonly isVerified: boolean;
  readonly applicableCategories: readonly string[];
  readonly requiredMeasurements: readonly ChartMeasurementKey[];
  readonly optionalMeasurements?: readonly ChartMeasurementKey[];
  readonly easeModelCm?: GarmentEaseModel;
  readonly rows: readonly SizeChartRow[];
}

export interface FitProfileMeasurements {
  readonly chest?: number;
  readonly waist?: number;
  readonly hips?: number;
  readonly height?: number;
  readonly inseam?: number;
}

export interface FitProfile {
  readonly unit: MeasurementUnit;
  readonly measurements: FitProfileMeasurements;
  readonly fitPreference: FitPreference;
  readonly rememberOnDevice: boolean;
  readonly updatedAt?: string;
}

export interface StoredFitProfilePayload {
  readonly version: 1;
  readonly profile: FitProfile;
}

export interface MeasurementComparisonDetail {
  readonly key: ChartMeasurementKey;
  readonly label: string;
  readonly userValueCm: number;
  readonly chartMinCm: number;
  readonly chartMaxCm: number;
  readonly effectiveMinCm: number;
  readonly effectiveMaxCm: number;
  readonly status: MeasurementComparisonStatus;
  readonly deltaCm: number;
}

export interface SizeRecommendationResult {
  readonly recommendedSize: string | null;
  readonly alternativeSizes: readonly string[];
  readonly confidence: RecommendationConfidence;
  readonly explanation: string;
  readonly tradeOffNote?: string;
  readonly matchedMeasurements: readonly MeasurementComparisonDetail[];
  readonly outOfRangeMeasurements: readonly MeasurementComparisonDetail[];
  readonly missingRequiredMeasurements: readonly ChartMeasurementKey[];
  readonly unavailableSizesSkipped: readonly string[];
  readonly limitations: readonly string[];
  readonly chartSourceLabel?: string;
  readonly chartMeasurementType?: SizeChartMeasurementType;
  readonly isIllustrativeChart: boolean;
  readonly isEstimate: true;
}

export interface FitProfileValidationError {
  readonly field: MeasurementKey;
  readonly message: string;
}

export interface FitProfileValidationResult {
  readonly isValid: boolean;
  readonly errors: Partial<Record<MeasurementKey, string>>;
  readonly list: readonly FitProfileValidationError[];
}

export const CORE_MEASUREMENT_KEYS: readonly CoreMeasurementKey[] = [
  "chest",
  "waist",
  "hips",
] as const;

export const OPTIONAL_MEASUREMENT_KEYS: readonly OptionalMeasurementKey[] = [
  "height",
  "inseam",
] as const;

export const MEASUREMENT_KEYS: readonly MeasurementKey[] = [
  "chest",
  "waist",
  "hips",
  "height",
  "inseam",
] as const;

export const FIT_PREFERENCES: readonly FitPreference[] = [
  "slim",
  "regular",
  "relaxed",
] as const;

export const MEASUREMENT_LABELS: Record<
  MeasurementKey | ChartMeasurementKey,
  string
> = {
  chest: "Chest",
  waist: "Waist",
  hips: "Hips",
  height: "Height",
  inseam: "Inseam",
  length: "Garment length",
};

export const MEASUREMENT_BOUNDS_CM: Record<
  MeasurementKey,
  MeasurementRange
> = {
  chest: { min: 60, max: 170 },
  waist: { min: 45, max: 160 },
  hips: { min: 65, max: 180 },
  height: { min: 120, max: 230 },
  inseam: { min: 50, max: 110 },
};

export const FIT_PREFERENCE_LABELS: Record<FitPreference, string> = {
  slim: "Slim",
  regular: "Regular",
  relaxed: "Relaxed",
};

export const FIT_PREFERENCE_DESCRIPTIONS: Record<FitPreference, string> = {
  slim: "Closer silhouette; leans smaller when between sizes.",
  regular: "Balanced everyday ease around the centre of each size.",
  relaxed: "Extra room to layer or move; leans larger when between sizes.",
};

export const CONFIDENCE_LABELS: Record<RecommendationConfidence, string> = {
  "good-match": "Good match",
  "possible-match": "Possible match",
  "limited-information": "Limited information",
  "no-reliable-recommendation": "No reliable recommendation",
};

export const UNAVAILABLE_SIZE_CHART_MESSAGE =
  "Size recommendation unavailable for this product because verified sizing information is not available.";
