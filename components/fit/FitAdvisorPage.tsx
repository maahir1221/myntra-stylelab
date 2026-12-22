"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  useId,
  useMemo,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type FormEvent,
} from "react";
import {
  clearFitProfile,
  convertMeasurementValue,
  formatMeasurement,
  formatMeasurementRange,
  getFitProfileServerSnapshot,
  getMeasurementBounds,
  hasAnyMeasurement,
  readFitProfileSnapshot,
  recommendSize,
  saveFitProfile,
  subscribeFitProfile,
  validateFitProfile,
} from "@/lib/fit/fit-advisor";
import {
  CONFIDENCE_LABELS,
  CORE_MEASUREMENT_KEYS,
  FIT_PREFERENCES,
  FIT_PREFERENCE_LABELS,
  MEASUREMENT_LABELS,
  OPTIONAL_MEASUREMENT_KEYS,
  type FitPreference,
  type FitProfile,
  type FitProfileMeasurements,
  type MeasurementKey,
  type MeasurementUnit,
} from "@/types/fit";
import type { Product } from "@/types/product";

export interface FitAdvisorPageProps {
  products: readonly Product[];
}

interface DraftFormState {
  unit: MeasurementUnit;
  fitPreference: FitPreference;
  rememberOnDevice: boolean;
  inputs: Record<MeasurementKey, string>;
}

const EMPTY_INPUTS: Record<MeasurementKey, string> = {
  chest: "",
  waist: "",
  hips: "",
  height: "",
  inseam: "",
};

const MEASUREMENT_GUIDE: readonly {
  key: MeasurementKey;
  tip: string;
}[] = [
  {
    key: "chest",
    tip: "Measure horizontally around the fullest part of your chest, keeping the tape snug, comfortable, and level across your back.",
  },
  {
    key: "waist",
    tip: "Measure around your natural waistline (narrowest point above the belly button) while standing relaxed.",
  },
  {
    key: "hips",
    tip: "Stand with feet together and measure around the fullest part of your hips, keeping the tape parallel to the floor.",
  },
  {
    key: "height",
    tip: "Optional reference. Stand barefoot against a flat wall and measure straight down from the crown of your head to the floor.",
  },
  {
    key: "inseam",
    tip: "Optional for tailored trousers and suits. Measure along the inside of your leg from the crotch seam down to the ankle bone.",
  },
];

/**
 * Japanese Swiss–inspired atmospheric gradient composed exclusively from the
 * approved StyleLab palette (Butter -> Muted Rose -> Raspberry -> Eggplant -> Espresso).
 * Extended warm Butter and Raspberry presence drifts organically further down
 * the panel while softening smoothly into a deep Eggplant base for legibility.
 */
const GRADIENT_PANEL_STYLE: CSSProperties = {
  backgroundColor: "#3D1C4F",
  backgroundImage: [
    "linear-gradient(176deg, rgba(247, 211, 176, 0.94) 0%, rgba(247, 211, 176, 0.62) 14%, rgba(233, 162, 181, 0.42) 26%, rgba(207, 56, 109, 0.34) 40%, rgba(61, 28, 79, 0.78) 58%, rgba(61, 28, 79, 0.94) 76%, rgba(40, 32, 39, 0.98) 100%)",
    "radial-gradient(ellipse 92% 52% at 12% 10%, rgba(247, 211, 176, 0.92) 0%, rgba(247, 211, 176, 0.45) 42%, transparent 74%)",
    "radial-gradient(ellipse 95% 58% at 88% 36%, rgba(207, 56, 109, 0.78) 0%, rgba(233, 162, 181, 0.34) 48%, transparent 78%)",
    "radial-gradient(ellipse 72% 42% at 24% 48%, rgba(233, 162, 181, 0.32) 0%, transparent 72%)",
    "linear-gradient(164deg, #F7D3B0 0%, #F2BEAC 18%, #E9A2B5 34%, #CF386D 56%, #5B2358 76%, #3D1C4F 88%, #282027 100%)",
  ].join(", "),
};

const GRADIENT_GRAIN_STYLE: CSSProperties = {
  backgroundImage:
    "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.88' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23g)' opacity='1'/%3E%3C/svg%3E\")",
  backgroundRepeat: "repeat",
  backgroundSize: "180px 180px",
};

function profileToDraft(profile: FitProfile | null): DraftFormState {
  if (!profile) {
    return {
      unit: "cm",
      fitPreference: "regular",
      rememberOnDevice: false,
      inputs: { ...EMPTY_INPUTS },
    };
  }

  return {
    unit: profile.unit,
    fitPreference: profile.fitPreference,
    rememberOnDevice: profile.rememberOnDevice,
    inputs: {
      chest:
        profile.measurements.chest !== undefined
          ? String(profile.measurements.chest)
          : "",
      waist:
        profile.measurements.waist !== undefined
          ? String(profile.measurements.waist)
          : "",
      hips:
        profile.measurements.hips !== undefined
          ? String(profile.measurements.hips)
          : "",
      height:
        profile.measurements.height !== undefined
          ? String(profile.measurements.height)
          : "",
      inseam:
        profile.measurements.inseam !== undefined
          ? String(profile.measurements.inseam)
          : "",
    },
  };
}

function parseDraftMeasurements(
  inputs: Record<MeasurementKey, string>,
): {
  measurements: FitProfileMeasurements;
  parseErrors: Partial<Record<MeasurementKey, string>>;
} {
  const measurements: Record<string, number | undefined> = {};
  const parseErrors: Partial<Record<MeasurementKey, string>> = {};
  const keys: readonly MeasurementKey[] = [
    ...CORE_MEASUREMENT_KEYS,
    ...OPTIONAL_MEASUREMENT_KEYS,
  ];

  for (const key of keys) {
    const raw = inputs[key].trim();
    if (!raw) continue;
    const numeric = Number(raw);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      parseErrors[key] = `${MEASUREMENT_LABELS[key]} must be a positive number.`;
      continue;
    }
    measurements[key] = numeric;
  }

  return {
    measurements: measurements as FitProfileMeasurements,
    parseErrors,
  };
}

export function FitAdvisorPage({ products }: FitAdvisorPageProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawProductSlug = searchParams.get("product")?.trim() ?? "";

  const storedProfile = useSyncExternalStore(
    subscribeFitProfile,
    readFitProfileSnapshot,
    getFitProfileServerSnapshot,
  );
  const isHydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  // Derive form values from storedProfile when untouched (no useEffect sync).
  const [draftOverride, setDraftOverride] = useState<DraftFormState | null>(null);
  const [formNotice, setFormNotice] = useState<string | null>(null);
  const [showErrors, setShowErrors] = useState(false);
  const [focusedField, setFocusedField] = useState<MeasurementKey | null>(null);

  const formIdPrefix = useId();

  const draft = useMemo(
    () => draftOverride ?? profileToDraft(storedProfile),
    [draftOverride, storedProfile],
  );

  const selectedProduct = useMemo(() => {
    if (!rawProductSlug) return null;
    return products.find((item) => item.slug === rawProductSlug) ?? null;
  }, [products, rawProductSlug]);

  const parsed = useMemo(
    () => parseDraftMeasurements(draft.inputs),
    [draft.inputs],
  );

  const candidateProfile: FitProfile = useMemo(
    () => ({
      unit: draft.unit,
      measurements: parsed.measurements,
      fitPreference: draft.fitPreference,
      rememberOnDevice: draft.rememberOnDevice,
    }),
    [draft.unit, parsed.measurements, draft.fitPreference, draft.rememberOnDevice],
  );

  const validation = useMemo(
    () => validateFitProfile(candidateProfile),
    [candidateProfile],
  );

  const combinedErrors = useMemo(
    () => ({ ...validation.errors, ...parsed.parseErrors }),
    [validation.errors, parsed.parseErrors],
  );

  const hasErrors = Object.keys(combinedErrors).length > 0;

  const evaluationProfile = useMemo<FitProfile | null>(() => {
    if (!hasErrors && hasAnyMeasurement(candidateProfile)) {
      return candidateProfile;
    }
    return storedProfile;
  }, [candidateProfile, hasErrors, storedProfile]);

  const recommendation = useMemo(() => {
    if (!selectedProduct) return null;
    return recommendSize({
      profile: evaluationProfile,
      product: selectedProduct,
    });
  }, [selectedProduct, evaluationProfile]);

  // Avoid repeating the illustrative-data notice when chartSourceLabel is shown.
  const dedupedLimitations = useMemo(() => {
    if (!recommendation) return [];
    if (!recommendation.chartSourceLabel) return recommendation.limitations;
    return recommendation.limitations.filter(
      (note) => !/^uses illustrative sample body-measurement data/i.test(note),
    );
  }, [recommendation]);

  const updateDraft = (updater: (prev: DraftFormState) => DraftFormState) => {
    setFormNotice(null);
    setDraftOverride((prev) => updater(prev ?? profileToDraft(storedProfile)));
  };

  function handleUnitChange(nextUnit: MeasurementUnit) {
    if (nextUnit === draft.unit) return;
    updateDraft((prev) => {
      const nextInputs: Record<MeasurementKey, string> = { ...prev.inputs };
      const keys: readonly MeasurementKey[] = [
        ...CORE_MEASUREMENT_KEYS,
        ...OPTIONAL_MEASUREMENT_KEYS,
      ];
      for (const key of keys) {
        const raw = prev.inputs[key].trim();
        if (!raw) continue;
        const numeric = Number(raw);
        if (Number.isFinite(numeric) && numeric > 0) {
          nextInputs[key] = String(
            convertMeasurementValue(numeric, prev.unit, nextUnit),
          );
        }
      }
      return {
        ...prev,
        unit: nextUnit,
        inputs: nextInputs,
      };
    });
  }

  function handleFitPreferenceChange(nextPreference: FitPreference) {
    updateDraft((prev) => ({ ...prev, fitPreference: nextPreference }));
  }

  function handleInputChange(key: MeasurementKey, value: string) {
    updateDraft((prev) => ({
      ...prev,
      inputs: { ...prev.inputs, [key]: value },
    }));
  }

  function handleRememberChange(checked: boolean) {
    updateDraft((prev) => ({ ...prev, rememberOnDevice: checked }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setShowErrors(true);

    if (hasErrors) {
      setFormNotice("Please fix the highlighted measurements before saving.");
      return;
    }

    if (!hasAnyMeasurement(candidateProfile)) {
      setFormNotice("Enter at least one measurement to create a fit profile.");
      return;
    }

    saveFitProfile(candidateProfile);
    setDraftOverride(null);
    setFormNotice(
      candidateProfile.rememberOnDevice
        ? "Fit profile saved on this device."
        : "Fit profile applied for this session.",
    );
  }

  function handleDeleteProfile() {
    clearFitProfile();
    setDraftOverride({
      unit: draft.unit,
      fitPreference: "regular",
      rememberOnDevice: false,
      inputs: { ...EMPTY_INPUTS },
    });
    setShowErrors(false);
    setFormNotice("Your fit profile was deleted.");
  }

  function handleSelectProduct(slug: string) {
    // Strictly pass product slug only — NEVER measurements — in the query string.
    const nextUrl = slug
      ? `/fit-advisor?product=${encodeURIComponent(slug)}`
      : "/fit-advisor";
    router.replace(nextUrl, { scroll: false });
  }

  const selectedProductImage =
    selectedProduct?.images.find((img) => img.role === "primary") ??
    selectedProduct?.images[0] ??
    null;

  const isSavedLocally = isHydrated && Boolean(storedProfile?.rememberOnDevice);
  const isSessionActive =
    isHydrated &&
    Boolean(storedProfile) &&
    !storedProfile?.rememberOnDevice;

  const hasOptionalValue =
    Boolean(draft.inputs.height.trim()) ||
    Boolean(draft.inputs.inseam.trim()) ||
    Boolean(combinedErrors.height) ||
    Boolean(combinedErrors.inseam);

  function renderMeasurementField(
    key: MeasurementKey,
    variant: "core" | "optional",
  ) {
    const inputId = `${formIdPrefix}-${key}`;
    const bounds = getMeasurementBounds(key, draft.unit);
    const errorMsg =
      showErrors || draft.inputs[key].trim() ? combinedErrors[key] : undefined;
    const isFocused = focusedField === key;
    const showRangeHint = isFocused && !errorMsg;

    return (
      <div key={key} className="flex flex-col">
        <label
          htmlFor={inputId}
          className={`text-[14px] font-semibold ${
            variant === "core" ? "text-espresso" : "text-ink-muted"
          }`}
        >
          {MEASUREMENT_LABELS[key]}
        </label>
        {/* C + D hybrid measurement capsule: soft Eggplant-tinted pill + inset unit capsule */}
        <div
          className={`mt-2 flex min-h-[58px] w-full items-center rounded-full bg-[#EDE3E9] p-1.5 pl-5 transition-all duration-150 md:min-h-[60px] ${
            errorMsg
              ? "ring-2 ring-raspberry-deep"
              : "ring-1 ring-transparent hover:bg-[#E9DCE4] focus-within:bg-[#F2E9EE] focus-within:ring-2 focus-within:ring-raspberry"
          }`}
        >
          <input
            id={inputId}
            type="number"
            inputMode="decimal"
            step="0.1"
            min={bounds.min}
            max={bounds.max}
            value={draft.inputs[key]}
            onChange={(e) => handleInputChange(key, e.target.value)}
            onFocus={() => setFocusedField(key)}
            onBlur={() =>
              setFocusedField((prev) => (prev === key ? null : prev))
            }
            aria-invalid={Boolean(errorMsg) || undefined}
            aria-describedby={
              errorMsg
                ? `${inputId}-error`
                : showRangeHint
                  ? `${inputId}-hint`
                  : undefined
            }
            className="w-full min-w-0 flex-1 bg-transparent py-2 pr-2 text-[16px] font-semibold tabular-nums text-eggplant placeholder:text-eggplant/45 focus:outline-none md:text-[17px]"
          />
          <span
            aria-hidden="true"
            className="inline-flex min-h-[42px] min-w-[44px] shrink-0 select-none items-center justify-center rounded-full bg-[#DCCAD7] px-3.5 text-[13px] font-semibold text-eggplant"
          >
            {draft.unit}
          </span>
        </div>
        {errorMsg ? (
          <p
            id={`${inputId}-error`}
            className="mt-1.5 text-[12px] font-medium text-raspberry-deep"
          >
            {errorMsg}
          </p>
        ) : showRangeHint ? (
          <p
            id={`${inputId}-hint`}
            className="mt-1.5 text-[12px] font-medium tabular-nums text-ink-muted"
          >
            Typical range: {bounds.min}–{bounds.max} {draft.unit}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div className="w-full overflow-x-clip">
      {/* ================================================================
          SECTION A — EDITORIAL INTRODUCTION (Restrained Warm Canvas)
          ================================================================ */}
      <section className="surface-grainy-hero w-full">
        <div className="relative z-10 mx-auto grid w-full max-w-content grid-cols-1 items-center gap-8 px-5 pb-9 pt-8 md:grid-cols-[minmax(0,1.35fr)_minmax(0,0.65fr)] md:gap-10 md:px-10 md:pb-11 md:pt-11 lg:px-12 xl:px-16">
          <div className="editorial-reveal">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-raspberry-deep">
              Your Personal Fitting Room
            </p>
            <h1 className="mt-2.5 font-display text-[clamp(2.3rem,4.7vw,4.1rem)] font-semibold leading-[1.0] tracking-[-0.02em] text-eggplant [font-optical-sizing:auto]">
              Fit, without the{" "}
              <em className="font-semibold italic text-raspberry">guesswork.</em>
            </h1>
            <p className="mt-3.5 max-w-[46ch] text-[15px] font-medium leading-[1.6] text-espresso md:text-[16px]">
              Find the size that feels right. Your measurements, your preferred
              fit, a clearer way to shop.
            </p>
          </div>

          <div className="editorial-media-reveal hidden md:block">
            <div className="relative ml-auto aspect-[4/5] max-h-[250px] w-full max-w-[210px] overflow-hidden rounded-[4px] bg-eggplant/10 lg:max-h-[275px] lg:max-w-[230px]">
              <Image
                src="/images/campaign/editorial-campaign.jpg"
                alt="Editorial fashion portrait showcasing tailored outerwear proportions"
                fill
                sizes="(max-width: 1024px) 210px, 230px"
                priority
                className="object-cover object-top"
              />
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================
          SECTION B — COMPACT SELECTED PRODUCT REFERENCE
          ================================================================ */}
      {rawProductSlug && (
        <section
          aria-label="Selected product"
          className="w-full border-y border-border-subtle bg-surface"
        >
          <div className="mx-auto w-full max-w-content px-5 py-4 md:px-10 lg:px-12 xl:px-16">
            {selectedProduct ? (
              <div className="flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3.5">
                  {selectedProductImage && (
                    <div className="relative h-18 w-14 shrink-0 overflow-hidden rounded-[3px] bg-butter/40">
                      <Image
                        src={selectedProductImage.src}
                        alt={selectedProductImage.alt || selectedProduct.name}
                        fill
                        sizes="56px"
                        className="object-cover"
                      />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink-muted">
                      {selectedProduct.brand}
                    </p>
                    <h2 className="mt-0.5 truncate font-display text-[clamp(1.15rem,2vw,1.5rem)] font-semibold leading-[1.15] tracking-[-0.015em] text-eggplant [font-optical-sizing:auto]">
                      {selectedProduct.name}
                    </h2>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-5 text-[13px] font-semibold">
                  <Link
                    href={`/products/${selectedProduct.slug}`}
                    className="text-eggplant underline decoration-1 underline-offset-4 transition-colors hover:text-raspberry-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-eggplant"
                  >
                    Back to Product
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleSelectProduct("")}
                    className="text-ink-muted transition-colors hover:text-eggplant focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-eggplant"
                  >
                    Change Item
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[14px] font-medium text-espresso">
                  No product found for &ldquo;{rawProductSlug}&rdquo;.
                </p>
                <Link
                  href="/catalogue"
                  className="text-[13px] font-semibold text-eggplant underline underline-offset-4 transition-colors hover:text-raspberry-deep"
                >
                  Browse Catalogue
                </Link>
              </div>
            )}
          </div>
        </section>
      )}

      {/* ================================================================
          SECTION C — THE FITTING EXPERIENCE
          ================================================================ */}
      <section className="mx-auto w-full max-w-content px-5 pb-20 pt-10 md:px-10 md:pb-24 md:pt-12 lg:px-12 xl:px-16">
        <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-14 xl:gap-18">
          {/* LEFT — YOUR FIT PROFILE */}
          <div className="editorial-reveal editorial-reveal-delay-1">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2
                id={`${formIdPrefix}-profile-heading`}
                className="font-display text-[clamp(1.6rem,2.6vw,2.15rem)] font-semibold leading-[1.1] tracking-[-0.02em] text-eggplant [font-optical-sizing:auto]"
              >
                Let&apos;s get your fit right.
              </h2>
              {(isSavedLocally || isSessionActive) && (
                <span className="text-[12px] font-semibold text-ink-muted">
                  {isSavedLocally ? "Saved locally" : "Session active"}
                </span>
              )}
            </div>

            <form
              onSubmit={handleSubmit}
              noValidate
              aria-labelledby={`${formIdPrefix}-profile-heading`}
              className="mt-7 space-y-7"
            >
              {/* 1. Unit (sole selective capsule control) & 2. Preferred Fit (underline tabs) */}
              <div className="flex flex-col gap-6 sm:flex-row sm:flex-wrap sm:items-end sm:gap-x-12">
                <div>
                  <p className="text-[13px] font-semibold text-espresso">
                    Measurement unit
                  </p>
                  <div
                    role="radiogroup"
                    aria-label="Measurement unit"
                    className="mt-2.5 inline-flex rounded-full bg-butter/55 p-1"
                  >
                    {(["cm", "in"] as const).map((unit) => {
                      const active = draft.unit === unit;
                      return (
                        <button
                          key={unit}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          aria-label={
                            unit === "cm" ? "Centimetres (cm)" : "Inches (in)"
                          }
                          onClick={() => handleUnitChange(unit)}
                          className={`inline-flex min-h-[36px] min-w-[58px] items-center justify-center rounded-full px-4 text-[13px] font-semibold transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-eggplant ${
                            active
                              ? "bg-eggplant text-cream"
                              : "bg-transparent text-espresso hover:text-eggplant"
                          }`}
                        >
                          {unit}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="text-[13px] font-semibold text-espresso">
                    Preferred fit
                  </p>
                  <div
                    role="radiogroup"
                    aria-label="Preferred fit"
                    className="mt-2 flex items-center gap-7 border-b border-border-subtle"
                  >
                    {FIT_PREFERENCES.map((pref) => {
                      const active = draft.fitPreference === pref;
                      return (
                        <button
                          key={pref}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => handleFitPreferenceChange(pref)}
                          className={`-mb-px inline-flex min-h-[42px] items-center border-b-2 pb-1 text-[14px] transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-eggplant ${
                            active
                              ? "border-raspberry font-bold text-eggplant"
                              : "border-transparent font-medium text-ink-muted hover:border-espresso/30 hover:text-espresso"
                          }`}
                        >
                          {FIT_PREFERENCE_LABELS[pref]}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* 3. Core Measurements (clean rectangular fields) */}
              <div>
                <p className="text-[13px] font-bold uppercase tracking-[0.12em] text-eggplant">
                  Core measurements
                </p>
                <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-3">
                  {CORE_MEASUREMENT_KEYS.map((key) =>
                    renderMeasurementField(key, "core"),
                  )}
                </div>
              </div>

              {/* 4. Optional Measurements (Collapsible) */}
              <div className="border-t border-border-subtle pt-4">
                <details className="group" open={hasOptionalValue || undefined}>
                  <summary className="flex cursor-pointer list-none items-center justify-between py-1 text-[14px] font-semibold text-espresso transition-colors hover:text-eggplant focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-eggplant [&::-webkit-details-marker]:hidden">
                    <span>Optional measurements (Height &amp; Inseam)</span>
                    <span
                      aria-hidden="true"
                      className="text-[18px] font-medium leading-none text-eggplant transition-transform duration-200 group-open:rotate-45"
                    >
                      +
                    </span>
                  </summary>
                  <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {OPTIONAL_MEASUREMENT_KEYS.map((key) =>
                      renderMeasurementField(key, "optional"),
                    )}
                  </div>
                </details>
              </div>

              {/* 5. Privacy & Profile Actions (moderately rounded rectangular buttons) */}
              <div className="space-y-5 border-t border-border-subtle pt-6">
                <label
                  htmlFor={`${formIdPrefix}-remember`}
                  className="flex cursor-pointer items-start gap-3"
                >
                  <input
                    id={`${formIdPrefix}-remember`}
                    type="checkbox"
                    checked={draft.rememberOnDevice}
                    onChange={(e) => handleRememberChange(e.target.checked)}
                    className="mt-1 h-4 w-4 shrink-0 accent-eggplant"
                  />
                  <span className="flex flex-col gap-0.5">
                    <span className="text-[14px] font-semibold text-espresso">
                      Remember on this device
                    </span>
                    <span className="text-[13px] font-medium leading-[1.5] text-ink-muted">
                      Your measurements stay on this device and never leave your
                      browser.
                    </span>
                  </span>
                </label>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <button
                    type="submit"
                    className="inline-flex min-h-[48px] flex-1 items-center justify-center rounded-[4px] bg-raspberry px-7 py-3 text-[14px] font-semibold tracking-[0.02em] text-white transition-colors duration-200 hover:bg-eggplant hover:text-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-eggplant"
                  >
                    {draft.rememberOnDevice
                      ? "Save Fit Profile"
                      : "Apply for Session"}
                  </button>

                  <button
                    type="button"
                    onClick={handleDeleteProfile}
                    className="inline-flex min-h-[48px] items-center justify-center rounded-[4px] border border-espresso/28 bg-transparent px-6 py-3 text-[14px] font-semibold text-espresso transition-colors duration-200 hover:border-eggplant hover:text-eggplant focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-eggplant"
                  >
                    Delete Profile
                  </button>
                </div>

                {formNotice && (
                  <p
                    role="status"
                    aria-live="polite"
                    className={`text-[13px] font-semibold ${
                      hasErrors ? "text-raspberry-deep" : "text-eggplant"
                    }`}
                  >
                    {formNotice}
                  </p>
                )}
              </div>
            </form>

            {/* Collapsed Measuring Guide */}
            <div className="mt-8 border-t border-border-subtle pt-4">
              <details className="group">
                <summary className="flex cursor-pointer list-none items-center justify-between py-1 text-[14px] font-semibold text-eggplant transition-colors hover:text-raspberry-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-eggplant [&::-webkit-details-marker]:hidden">
                  <span>How to Measure Accurately</span>
                  <span
                    aria-hidden="true"
                    className="text-[18px] font-medium leading-none text-eggplant transition-transform duration-200 group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <dl className="mt-4 space-y-3.5 text-[14px] leading-[1.6] text-espresso">
                  {MEASUREMENT_GUIDE.map((item) => (
                    <div key={item.key}>
                      <dt className="font-semibold text-eggplant">
                        {MEASUREMENT_LABELS[item.key]}
                      </dt>
                      <dd className="mt-0.5 font-medium text-ink-muted">
                        {item.tip}
                      </dd>
                    </div>
                  ))}
                </dl>
              </details>
            </div>
          </div>

          {/* RIGHT — ATMOSPHERIC JAPANESE SWISS GRADIENT RESULT PANEL */}
          <aside
            aria-labelledby={`${formIdPrefix}-result-heading`}
            style={GRADIENT_PANEL_STYLE}
            className="editorial-reveal editorial-reveal-delay-2 relative overflow-hidden rounded-[6px] text-cream lg:sticky lg:top-24"
          >
            {/* Subtle risograph film-grain overlay */}
            <div
              aria-hidden="true"
              style={GRADIENT_GRAIN_STYLE}
              className="pointer-events-none absolute inset-0 opacity-[0.065] mix-blend-soft-light"
            />

            {/* Luminous upper horizon carrying dark-Eggplant eyebrow (AAA contrast) */}
            <div className="relative z-10 px-6 pb-8 pt-7 sm:px-8 lg:px-10">
              <h2
                id={`${formIdPrefix}-result-heading`}
                className="text-[11px] font-bold uppercase tracking-[0.18em] text-eggplant"
              >
                {selectedProduct ? "Your Fit Result" : "Choose a Product"}
              </h2>
            </div>

            {/* Deep Eggplant-anchored main content region (contrast-matched to gradient stop) */}
            <div className="relative z-10 px-6 pb-9 pt-2 sm:px-8 lg:px-10 lg:pb-10">
              {selectedProduct && recommendation ? (
                (() => {
                  const hasComparison =
                    recommendation.matchedMeasurements.length > 0 ||
                    recommendation.outOfRangeMeasurements.length > 0;
                  return (
                    <div
                      key={`${selectedProduct.id}-${recommendation.confidence}-${recommendation.recommendedSize ?? "none"}`}
                      className="transition-opacity duration-300"
                    >
                      {/* Classification status (light Butter/Peach zone -> Eggplant) */}
                      <p className="text-[13px] font-semibold uppercase tracking-[0.12em] text-eggplant">
                        {CONFIDENCE_LABELS[recommendation.confidence]}
                      </p>

                      {/* Controlled editorial display result (Butter/Rose zone -> Eggplant/Espresso) */}
                      {recommendation.recommendedSize ? (
                        <div className="mt-2.5 flex flex-wrap items-baseline gap-x-5 gap-y-2">
                          <p className="font-display text-[clamp(3.6rem,6.5vw,5.1rem)] font-bold leading-[0.92] tracking-[-0.025em] text-eggplant [font-optical-sizing:auto]">
                            {recommendation.recommendedSize}
                          </p>
                          <div className="space-y-0.5">
                            <p className="text-[15px] font-semibold text-espresso">
                              Estimated ·{" "}
                              {FIT_PREFERENCE_LABELS[draft.fitPreference]} fit
                            </p>
                            {recommendation.alternativeSizes.length > 0 && (
                              <p className="text-[14px] font-medium text-eggplant">
                                Alternative:{" "}
                                {recommendation.alternativeSizes.join(", ")}
                              </p>
                            )}
                          </div>
                        </div>
                      ) : (
                        <p className="mt-2.5 font-display text-[clamp(1.75rem,3vw,2.35rem)] font-semibold leading-[1.1] tracking-[-0.02em] text-eggplant [font-optical-sizing:auto]">
                          {recommendation.confidence === "limited-information"
                            ? "Let's check the sizing details."
                            : "No single size recommended"}
                        </p>
                      )}

                      {/* Honest concise explanation (Rose zone when tall -> Espresso; deep wine/Eggplant when compact -> Cream) */}
                      <p
                        className={`mt-4 max-w-[46ch] text-[15px] font-medium leading-[1.62] ${
                          hasComparison ? "text-espresso" : "text-cream"
                        }`}
                      >
                        {recommendation.explanation}
                      </p>

                      {/* Close-size trade-off note (mid transition zone -> Espresso on tall panel, Cream on compact) */}
                      {recommendation.tradeOffNote && (
                        <p
                          className={`mt-4 border-l-2 border-butter/85 pl-4 text-[14px] font-medium leading-[1.6] ${
                            hasComparison ? "text-espresso" : "text-cream"
                          }`}
                        >
                          {recommendation.tradeOffNote}
                        </p>
                      )}

                      {/* Missing required fields (deep Eggplant region -> Butter) */}
                      {recommendation.missingRequiredMeasurements.length > 0 && (
                        <p className="mt-4 text-[14px] font-semibold text-butter">
                          Needed:{" "}
                          {recommendation.missingRequiredMeasurements
                            .map((key) => MEASUREMENT_LABELS[key])
                            .join(", ")}
                        </p>
                      )}

                      {/* Refined Measurement Comparison (deep Eggplant region -> Cream / Muted Rose / Butter) */}
                      {hasComparison && (
                        <div className="mt-7 border-t border-cream/20 pt-5">
                          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-rose">
                            Measurement Comparison
                          </p>
                          <ul className="mt-2.5 divide-y divide-cream/16">
                            {[
                              ...recommendation.matchedMeasurements,
                              ...recommendation.outOfRangeMeasurements,
                            ].map((detail) => (
                              <li
                                key={detail.key}
                                className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2.5 text-[14px] tabular-nums"
                              >
                                <span className="font-semibold text-cream">
                                  {detail.label}
                                </span>
                                <div className="flex flex-wrap items-baseline gap-x-4 gap-y-0.5 font-medium text-cream/85">
                                  <span>
                                    You{" "}
                                    {formatMeasurement(
                                      detail.userValueCm,
                                      draft.unit,
                                    )}
                                  </span>
                                  <span>
                                    Chart{" "}
                                    {formatMeasurementRange(
                                      detail.effectiveMinCm,
                                      detail.effectiveMaxCm,
                                      draft.unit,
                                    )}
                                  </span>
                                  <span
                                    className={`font-semibold ${
                                      detail.status === "in-range"
                                        ? "text-butter"
                                        : "text-rose"
                                    }`}
                                  >
                                    {detail.status === "in-range"
                                      ? "Match"
                                      : detail.status === "above-range"
                                        ? `+${formatMeasurement(detail.deltaCm, draft.unit)}`
                                        : `-${formatMeasurement(detail.deltaCm, draft.unit)}`}
                                  </span>
                                </div>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Action back to PDP */}
                      <div className="mt-7">
                        <Link
                          href={`/products/${selectedProduct.slug}`}
                          className={
                            recommendation.recommendedSize
                              ? "inline-flex min-h-[48px] items-center justify-center rounded-[4px] bg-cream px-7 py-2.5 text-[14px] font-semibold tracking-[0.02em] text-eggplant transition-colors duration-200 hover:bg-butter focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-butter"
                              : "inline-flex min-h-[46px] items-center justify-center rounded-[4px] border border-cream/55 px-6 py-2.5 text-[14px] font-semibold text-cream transition-colors duration-200 hover:bg-cream hover:text-eggplant focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-butter"
                          }
                        >
                          Review on Product Page
                        </Link>
                      </div>

                      {/* Single deduplicated source disclaimer & limitations (deep Eggplant/Espresso -> Cream/Rose) */}
                      {(recommendation.chartSourceLabel ||
                        dedupedLimitations.length > 0) && (
                        <div className="mt-7 space-y-1.5 border-t border-cream/18 pt-4 text-[13px] font-medium leading-[1.55] text-cream/85">
                          {recommendation.chartSourceLabel && (
                            <p>
                              {recommendation.chartSourceLabel}
                              {recommendation.chartMeasurementType
                                ? ` (${recommendation.chartMeasurementType} chart).`
                                : ""}
                            </p>
                          )}
                          {dedupedLimitations.length > 0 && (
                            <ul className="space-y-1 text-rose">
                              {dedupedLimitations.map((note) => (
                                <li key={note}>{note}</li>
                              ))}
                            </ul>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })()
              ) : (
                <div>
                  <p className="font-display text-[clamp(1.7rem,2.9vw,2.25rem)] font-semibold leading-[1.1] tracking-[-0.02em] text-eggplant [font-optical-sizing:auto]">
                    Pick an item to try your fit.
                  </p>
                  <p className="mt-3 max-w-[44ch] text-[15px] font-medium leading-[1.6] text-espresso">
                    Select any piece below to compare your measurements against
                    its sizing information.
                  </p>

                  <ul className="mt-6 divide-y divide-cream/16 border-t border-cream/20">
                    {products.map((item, idx) => {
                      const hasChart = Boolean(item.sizeChart);
                      const isWarmTop = idx <= 3;
                      const isMidTransition = idx === 4 || idx === 5;
                      return (
                        <li key={item.id}>
                          <button
                            type="button"
                            onClick={() => handleSelectProduct(item.slug)}
                            className={`flex w-full items-baseline justify-between gap-4 py-3 text-left transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-butter ${
                              isWarmTop
                                ? "hover:text-raspberry"
                                : "hover:text-butter"
                            }`}
                          >
                            <div className="min-w-0">
                              <p
                                className={`truncate text-[15px] font-semibold ${
                                  isWarmTop ? "text-eggplant" : "text-cream"
                                }`}
                              >
                                {item.name}
                              </p>
                              <p
                                className={`mt-0.5 text-[13px] font-medium ${
                                  isWarmTop
                                    ? "text-espresso"
                                    : isMidTransition
                                      ? "text-cream/90"
                                      : "text-cream/80"
                                }`}
                              >
                                {item.brand}
                              </p>
                            </div>
                            <span
                              className={`shrink-0 text-[12px] font-semibold ${
                                isWarmTop
                                  ? hasChart
                                    ? "text-eggplant"
                                    : "text-espresso"
                                  : isMidTransition
                                    ? "text-cream"
                                    : hasChart
                                      ? "text-butter"
                                      : "text-rose"
                              }`}
                            >
                              {hasChart ? "Chart" : "No chart"}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}
