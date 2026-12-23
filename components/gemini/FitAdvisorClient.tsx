"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  fetchProducts,
  requestFitRecommendation,
} from "@/lib/gemini/api-client";
import { GEMINI_PRODUCTS } from "@/lib/gemini/data";
import type { FitRecommendationDTO } from "@/types/domain";

export function FitAdvisorClient() {
  const [unit, setUnit] = useState<"cm" | "in">("cm");
  const [heightCm, setHeightCm] = useState(172);
  const [weightKg, setWeightKg] = useState(68);
  const [chestCm, setChestCm] = useState<string>("");
  const [waistCm, setWaistCm] = useState<string>("");
  const [preferredFit, setPreferredFit] = useState<"slim" | "regular" | "relaxed">("regular");
  const [showStock, setShowStock] = useState(false);
  const [liveProductId, setLiveProductId] = useState<string | null>(null);
  const [liveResult, setLiveResult] = useState<FitRecommendationDTO | null>(null);

  useEffect(() => {
    let active = true;
    fetchProducts({ category: "top", limit: 1 }).then((res) => {
      if (active && res.ok && res.data.items[0]) {
        setLiveProductId(res.data.items[0].id);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!liveProductId) return;
    let active = true;
    const chest = chestCm ? Number(chestCm) : undefined;
    const waist = waistCm ? Number(waistCm) : undefined;
    const timer = window.setTimeout(() => {
      requestFitRecommendation({
        productId: liveProductId,
        heightCm,
        weightKg,
        preferredFit,
        chestCm: chest && Number.isFinite(chest) ? chest : undefined,
        waistCm: waist && Number.isFinite(waist) ? waist : undefined,
      }).then((res) => {
        if (active && res.ok) setLiveResult(res.data);
      });
    }, 250);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [liveProductId, heightCm, weightKg, chestCm, waistCm, preferredFit]);

  const fallbackResult = useMemo(() => {
    let score = (heightCm - 150) * 0.42 + (weightKg - 48) * 0.78;
    let precision = 0;
    const chest = Number(chestCm);
    const waist = Number(waistCm);
    if (chestCm && Number.isFinite(chest) && chest > 60) {
      score = score * 0.55 + (chest - 72) * 0.9;
      precision++;
    }
    if (waistCm && Number.isFinite(waist) && waist > 50) {
      score = score * 0.7 + (waist - 62) * 0.6;
      precision++;
    }
    if (preferredFit === "slim") score -= 4;
    if (preferredFit === "relaxed") score += 4;

    let size = "M";
    let alt = "L";
    if (score < 16) {
      size = "S";
      alt = "M";
    } else if (score < 28) {
      size = "M";
      alt = score > 22 ? "L" : "S";
    } else if (score < 39) {
      size = "L";
      alt = score > 34 ? "XL" : "M";
    } else {
      size = "XL";
      alt = "L";
    }
    const fitScore = Math.min(95, Math.round(78 + precision * 7));
    const bmi = (weightKg / Math.pow(heightCm / 100, 2)).toFixed(1);
    return { size, alt, fitScore, bmi, sufficient: precision > 0 };
  }, [heightCm, weightKg, chestCm, waistCm, preferredFit]);

  const result = liveResult
    ? {
        size: liveResult.recommendedSize,
        alt: liveResult.alternativeSize ?? fallbackResult.alt,
        fitScore: liveResult.fitScore,
        bmi: fallbackResult.bmi,
        sufficient: liveResult.measurementsSufficient,
      }
    : fallbackResult;

  const circumference = 314.16;
  const dashOffset = circumference * (1 - result.fitScore / 100);
  const displayHeight =
    unit === "cm" ? `${heightCm} cm` : `${(heightCm / 2.54).toFixed(1)} in`;

  return (
    <div className="space-y-8">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-myntra">
          Smart Size &amp; Fit Confidence Advisor
        </p>
        <h1 className="mt-1 font-serif text-4xl font-medium text-obsidian">
          Find your size with confidence
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-warmgray">
          Scores are estimates — always confirm against product measurements.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Controls */}
        <section className="space-y-6 rounded-3xl border border-black/10 bg-white p-6 shadow-sm lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-2xl font-medium text-obsidian">
              Your Measurements
            </h2>
            <div className="inline-flex rounded-full border border-black/10 bg-stonebg p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setUnit("cm")}
                className={`rounded-full px-3 py-1 ${unit === "cm" ? "bg-obsidian text-white" : "text-warmgray"}`}
              >
                cm
              </button>
              <button
                type="button"
                onClick={() => setUnit("in")}
                className={`rounded-full px-3 py-1 ${unit === "in" ? "bg-obsidian text-white" : "text-warmgray"}`}
              >
                inches
              </button>
            </div>
          </div>

          <label className="block">
            <div className="flex justify-between text-xs font-semibold text-obsidian">
              <span>Height</span>
              <span className="text-myntra">{displayHeight}</span>
            </div>
            <input
              type="range"
              min={145}
              max={205}
              value={heightCm}
              onChange={(e) => setHeightCm(Number(e.target.value))}
              className="mt-2 h-1.5 w-full accent-myntra"
            />
          </label>

          <label className="block">
            <div className="flex justify-between text-xs font-semibold text-obsidian">
              <span>Weight</span>
              <span className="text-myntra">{weightKg} kg</span>
            </div>
            <input
              type="range"
              min={40}
              max={125}
              value={weightKg}
              onChange={(e) => setWeightKg(Number(e.target.value))}
              className="mt-2 h-1.5 w-full accent-myntra"
            />
          </label>

          <div>
            <p className="text-xs font-semibold text-obsidian">Preferred Fit</p>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {(["slim", "regular", "relaxed"] as const).map((fit) => (
                <button
                  key={fit}
                  type="button"
                  onClick={() => setPreferredFit(fit)}
                  className={`rounded-xl border py-2.5 text-xs font-semibold capitalize transition-colors ${
                    preferredFit === fit
                      ? "border-obsidian bg-obsidian text-white"
                      : "border-black/15 bg-stonebg/50 text-obsidian hover:border-obsidian"
                  }`}
                >
                  {fit}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-obsidian">
              Chest (cm, optional)
              <input
                type="number"
                min={60}
                max={160}
                value={chestCm}
                onChange={(e) => setChestCm(e.target.value)}
                placeholder="e.g. 97"
                className="mt-1.5 w-full rounded-xl border border-black/15 bg-stonebg/50 px-3.5 py-2.5 text-sm font-normal"
              />
            </label>
            <label className="block text-xs font-semibold text-obsidian">
              Waist (cm, optional)
              <input
                type="number"
                min={50}
                max={150}
                value={waistCm}
                onChange={(e) => setWaistCm(e.target.value)}
                placeholder="e.g. 82"
                className="mt-1.5 w-full rounded-xl border border-black/15 bg-stonebg/50 px-3.5 py-2.5 text-sm font-normal"
              />
            </label>
          </div>
        </section>

        {/* Right Editorial Butter -> Rose -> Raspberry -> Deep Eggplant Recommendation Card */}
        <section className="fit-editorial-card flex flex-col justify-between rounded-3xl p-7 text-white shadow-xl lg:col-span-5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-obsidian">
              Recommended Fit · Heuristic Estimate
            </p>
            <div className="mt-6 flex items-center gap-6">
              <div className="relative h-28 w-28 shrink-0">
                <svg className="h-28 w-28 -rotate-90" viewBox="0 0 120 120">
                  <circle
                    cx="60"
                    cy="60"
                    r="50"
                    fill="none"
                    stroke="rgba(255,255,255,0.28)"
                    strokeWidth="9"
                  />
                  <circle
                    cx="60"
                    cy="60"
                    r="50"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-serif text-4xl font-semibold text-white">
                    {result.size}
                  </span>
                  <span className="text-[10px] font-semibold text-white/85">
                    {result.fitScore}% est.
                  </span>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-white/80">
                  Runner-up: Size {result.alt}
                </p>
                <p className="mt-1 font-serif text-2xl font-medium">
                  Index {result.bmi} · {preferredFit}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-white/85">
                  {result.sufficient
                    ? "Incorporates your optional body measurements for a tighter heuristic match."
                    : "Height/weight fallback estimate — add chest or waist cm for greater confidence."}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-6 space-y-3 border-t border-white/20 pt-5">
            <button
              type="button"
              onClick={() => setShowStock((v) => !v)}
              className="w-full rounded-full bg-white/15 py-2 text-xs font-semibold text-white backdrop-blur-sm hover:bg-white/25"
            >
              {showStock ? "Hide" : "Show"} Size {result.size} Stock Preview
            </button>
            {showStock && (
              <div className="space-y-1.5 rounded-2xl bg-black/25 p-3 text-xs">
                {GEMINI_PRODUCTS.slice(0, 4).map((p) => (
                  <div key={p.id} className="flex justify-between">
                    <span className="truncate pr-2">{p.name}</span>
                    <span className="font-semibold">
                      {(p.stock[result.size] ?? 0) > 0
                        ? `${p.stock[result.size]} left`
                        : "OOS"}
                    </span>
                  </div>
                ))}
              </div>
            )}
            <Link
              href="/shop"
              className="block w-full rounded-full bg-white py-3 text-center text-xs font-semibold uppercase tracking-wider text-obsidian hover:bg-stonebg"
            >
              Shop Size {result.size} Picks
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
