"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  GEMINI_RUNWAY_LOOKS,
  GEMINI_SPOTLIGHT_SWATCHES,
  getGeminiProduct,
  type GeminiSlot,
} from "@/lib/gemini/data";
import { formatPaise } from "@/lib/money";

const HOTSPOT_POSITIONS: Record<
  GeminiSlot,
  { x: string; y: string; origin: string; label: string }
> = {
  top: { x: "50%", y: "28%", origin: "50% 26%", label: "Top" },
  layer: { x: "50%", y: "28%", origin: "50% 26%", label: "Layer" },
  bottom: { x: "52%", y: "60%", origin: "50% 58%", label: "Bottom" },
  footwear: { x: "50%", y: "88%", origin: "50% 88%", label: "Footwear" },
  accessory: { x: "66%", y: "34%", origin: "65% 34%", label: "Accessory" },
};

export function RunwayHomeClient() {
  const [activeIdx, setActiveIdx] = useState(0);
  const [mode, setMode] = useState<"gallery" | "focus">("gallery");
  const [focusedSlot, setFocusedSlot] = useState<GeminiSlot | null>(null);
  const [dragOffset, setDragOffset] = useState(0);
  const dragStart = useRef<number | null>(null);

  // BIZZJUMP Kinetic Spotlight state
  const [swatchIdx, setSwatchIdx] = useState(0);
  const [swapping, setSwapping] = useState(false);

  const look = GEMINI_RUNWAY_LOOKS[activeIdx] ?? GEMINI_RUNWAY_LOOKS[0];
  const swatch =
    GEMINI_SPOTLIGHT_SWATCHES[swatchIdx] ?? GEMINI_SPOTLIGHT_SWATCHES[0];

  // Dynamically shift the page background color just like the Gemini Bruma Runway!
  useEffect(() => {
    document.body.style.backgroundColor = look.pageBg;
    return () => {
      document.body.style.backgroundColor = "#eef2fc";
    };
  }, [look.pageBg]);

  const stepLook = (delta: number) => {
    setFocusedSlot(null);
    setActiveIdx(
      (prev) =>
        (prev + delta + GEMINI_RUNWAY_LOOKS.length) % GEMINI_RUNWAY_LOOKS.length
    );
  };

  const lookEntries = (
    Object.entries(look.items) as Array<[GeminiSlot, string | undefined]>
  )
    .map(([slot, pid]) => {
      const product = pid ? getGeminiProduct(pid) : undefined;
      return product ? { slot, product } : null;
    })
    .filter((x): x is { slot: GeminiSlot; product: NonNullable<ReturnType<typeof getGeminiProduct>> } => x !== null);

  const totalPaise = lookEntries.reduce((sum, e) => sum + e.product.pricePaise, 0);
  const activeHotspot = focusedSlot ? HOTSPOT_POSITIONS[focusedSlot] : null;
  const focusedProduct = focusedSlot
    ? lookEntries.find((e) => e.slot === focusedSlot)?.product ?? null
    : null;

  const handleSwatch = (idx: number) => {
    if (idx === swatchIdx) return;
    setSwapping(true);
    setTimeout(() => {
      setSwatchIdx(idx);
      setSwapping(false);
    }, 180);
  };

  return (
    <div className="space-y-10">
      {/* Editorial Header */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white/80 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-myntra">
            <span className="h-1.5 w-1.5 rounded-full bg-myntra" />
            Myntra StyleLab · Interactive Runway
          </p>
          <h1 className="mt-3 font-serif text-4xl font-medium leading-[1.04] tracking-tight text-obsidian sm:text-5xl lg:text-6xl">
            Curated looks,{" "}
            <span className="italic text-myntra">sized with confidence.</span>
          </h1>
          <p className="mt-2.5 max-w-xl text-sm text-warmgray sm:text-base">
            Drag the color-shifting runway floor to browse transparent cutout edits, inspect pulsing garment hotspots, and jump into the Outfit Builder.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/studio"
            className="rounded-full bg-obsidian px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-myntra"
          >
            Open Outfit Builder
          </Link>
          <Link
            href="/shop"
            className="rounded-full border border-black/15 bg-white/90 px-5 py-2.5 text-xs font-semibold text-obsidian transition-colors hover:border-obsidian"
          >
            Browse Catalogue
          </Link>
        </div>
      </div>

      {/* BRUMA MOVABLE COLOR-SHIFTING RUNWAY STAGE */}
      <section
        aria-label="Bruma movable runway studio"
        className="runway-stage-bg relative overflow-hidden rounded-[2rem] border border-black/10 shadow-lg"
        style={{ backgroundColor: look.stageBg }}
      >
        {/* Ambient Parallax Orbs */}
        <div
          aria-hidden="true"
          className="ambient-orb absolute -left-24 -top-24 h-80 w-80 rounded-full opacity-80 blur-3xl"
          style={{
            backgroundColor: look.orbLeft,
            transform: `translate(${(activeIdx - 2) * 18}px, 10px)`,
          }}
        />
        <div
          aria-hidden="true"
          className="ambient-orb absolute -bottom-24 -right-24 h-96 w-96 rounded-full opacity-80 blur-3xl"
          style={{
            backgroundColor: look.orbRight,
            transform: `translate(${-(activeIdx - 2) * 18}px, -10px)`,
          }}
        />

        {/* Stage Top Bar */}
        <div className="relative z-20 flex flex-wrap items-center justify-between gap-3 px-5 pt-5 sm:px-7">
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-white/80 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-obsidian backdrop-blur-sm">
              {look.code}
            </span>
            <span className="rounded-full border border-black/10 bg-white/60 px-3 py-1 text-[11px] font-medium text-obsidian/80 backdrop-blur-sm">
              {look.moodLabel}
            </span>
          </div>

          <div className="inline-flex rounded-full border border-black/10 bg-white/80 p-1 backdrop-blur-sm">
            <button
              type="button"
              onClick={() => {
                setMode("gallery");
                setFocusedSlot(null);
              }}
              className={`rounded-full px-3.5 py-1 text-xs font-semibold transition-colors ${
                mode === "gallery"
                  ? "bg-obsidian text-white"
                  : "text-obsidian/70 hover:text-obsidian"
              }`}
            >
              Runway Floor
            </button>
            <button
              type="button"
              onClick={() => setMode("focus")}
              className={`rounded-full px-3.5 py-1 text-xs font-semibold transition-colors ${
                mode === "focus"
                  ? "bg-obsidian text-white"
                  : "text-obsidian/70 hover:text-obsidian"
              }`}
            >
              Focus Zoom
            </button>
          </div>
        </div>

        {mode === "gallery" ? (
          <div className="relative z-10 overflow-hidden px-4 pb-6 pt-4 sm:px-6">
            {/* Giant Parallax Archivo Black Word */}
            <div
              aria-hidden="true"
              className="runway-bg-word pointer-events-none absolute inset-x-0 top-12 text-center text-[4.5rem] uppercase sm:text-[9rem] lg:text-[12rem]"
              style={{ transform: `translateX(${dragOffset * 0.25}px)` }}
            >
              {look.word}
            </div>

            {/* Floor Shadow Line */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-10 bottom-28 h-px bg-black/15"
            />

            {/* Draggable Horizontal Model Floor Track */}
            <div
              onPointerDown={(e) => {
                dragStart.current = e.clientX;
              }}
              onPointerMove={(e) => {
                if (dragStart.current === null) return;
                setDragOffset(e.clientX - dragStart.current);
              }}
              onPointerUp={() => {
                if (dragStart.current === null) return;
                if (dragOffset < -55) stepLook(1);
                else if (dragOffset > 55) stepLook(-1);
                dragStart.current = null;
                setDragOffset(0);
              }}
              onPointerCancel={() => {
                dragStart.current = null;
                setDragOffset(0);
              }}
              className={`floor-track relative z-10 mx-auto flex min-h-[380px] cursor-grab select-none items-end justify-center gap-2 pb-6 pt-6 sm:min-h-[470px] sm:gap-5 ${
                dragOffset !== 0 ? "is-dragging" : ""
              }`}
              style={{ transform: `translateX(${dragOffset * 0.4}px)` }}
            >
              {GEMINI_RUNWAY_LOOKS.slice(
                Math.max(0, activeIdx - 1),
                Math.min(GEMINI_RUNWAY_LOOKS.length, activeIdx + 2)
              ).map((item) => {
                const idx = GEMINI_RUNWAY_LOOKS.findIndex((l) => l.id === item.id);
                const isActive = idx === activeIdx;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (isActive) {
                        setMode("focus");
                      } else {
                        setActiveIdx(idx);
                      }
                    }}
                    className={`floor-model-slot relative flex flex-col items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-myntra ${
                      isActive
                        ? "is-active z-20 w-56 sm:w-72"
                        : "hidden w-44 sm:flex lg:w-52"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.cutoutImage}
                      alt={item.title}
                      draggable={false}
                      className="floor-model-img h-[330px] w-auto object-contain sm:h-[420px]"
                    />
                    {isActive && (
                      <span className="mt-2 rounded-full bg-white/85 px-3 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-obsidian shadow-sm">
                        Tap to Focus Zoom
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Bottom Editorial Dock */}
            <div className="relative z-20 flex flex-col items-start justify-between gap-4 rounded-2xl border border-white/60 bg-white/75 px-5 py-3.5 backdrop-blur-md md:flex-row md:items-center">
              <div>
                <p className="font-serif text-xl font-medium text-obsidian">
                  {look.title}
                </p>
                <p className="text-[11px] text-obsidian/70">
                  {look.occasion} · Complete Look {formatPaise(totalPaise)} · Drag floor or tap thumbnails
                </p>
              </div>

              {/* Thumbnail Switcher Dock */}
              <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
                {GEMINI_RUNWAY_LOOKS.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-label={`Select ${item.title}`}
                    onClick={() => setActiveIdx(idx)}
                    className={`h-11 w-9 shrink-0 overflow-hidden rounded-lg border-2 bg-white/70 transition-all ${
                      idx === activeIdx
                        ? "scale-105 border-myntra shadow-sm"
                        : "border-transparent opacity-65 hover:opacity-100"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.cutoutImage}
                      alt={item.code}
                      className="h-full w-full object-contain"
                    />
                  </button>
                ))}
              </div>

              {/* Prev / Next Arrows */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Previous look"
                  onClick={() => stepLook(-1)}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-black/15 bg-white text-sm text-obsidian hover:bg-obsidian hover:text-white"
                >
                  ←
                </button>
                <span className="min-w-[3.2rem] text-center text-xs font-semibold text-obsidian">
                  {activeIdx + 1} / {GEMINI_RUNWAY_LOOKS.length}
                </span>
                <button
                  type="button"
                  aria-label="Next look"
                  onClick={() => stepLook(1)}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-black/15 bg-white text-sm text-obsidian hover:bg-obsidian hover:text-white"
                >
                  →
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Focus Zoom Split Stage */
          <div className="relative z-10 grid min-h-[540px] grid-cols-1 lg:grid-cols-12">
            {/* Left Zoomable Cutout Stage */}
            <div className="relative flex min-h-[440px] items-center justify-center overflow-hidden p-6 lg:col-span-7">
              <div
                aria-hidden="true"
                className="runway-bg-word pointer-events-none absolute inset-x-0 top-12 text-center text-[4rem] uppercase sm:text-[7rem]"
              >
                {look.word}
              </div>

              <div
                className="runway-camera relative z-10 inline-flex items-center justify-center"
                style={{
                  transform: activeHotspot ? "scale(1.18)" : "scale(1)",
                  transformOrigin: activeHotspot?.origin ?? "50% 50%",
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={look.cutoutImage}
                  alt={look.title}
                  className="floor-model-img h-[430px] w-auto object-contain sm:h-[490px]"
                />

                {/* Pulsing Hotspot Pins */}
                {lookEntries.map(({ slot }) => {
                  const pos = HOTSPOT_POSITIONS[slot];
                  const active = focusedSlot === slot;
                  return (
                    <button
                      key={slot}
                      type="button"
                      aria-label={`Focus ${pos.label}`}
                      onClick={() => setFocusedSlot(active ? null : slot)}
                      style={{ left: pos.x, top: pos.y }}
                      className="absolute -translate-x-1/2 -translate-y-1/2 focus-visible:outline-none"
                    >
                      <span className="relative flex h-6 w-6 items-center justify-center">
                        <span className="hotspot-ring absolute h-full w-full rounded-full bg-myntra" />
                        <span
                          className={`relative h-3 w-3 rounded-full border-2 border-white shadow ${
                            active ? "bg-obsidian" : "bg-myntra"
                          }`}
                        />
                      </span>
                    </button>
                  );
                })}
              </div>

              {focusedProduct && (
                <div className="absolute bottom-5 left-5 right-5 z-20 flex items-center justify-between gap-3 rounded-2xl border border-black/10 bg-white/95 px-4 py-3 shadow-lg backdrop-blur-md">
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-myntra">
                      {focusedSlot} · Focused
                    </p>
                    <p className="truncate text-sm font-semibold text-obsidian">
                      {focusedProduct.name} · {formatPaise(focusedProduct.pricePaise)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFocusedSlot(null)}
                    className="shrink-0 rounded-full border border-black/15 px-3 py-1 text-[11px] font-semibold text-obsidian hover:bg-obsidian hover:text-white"
                  >
                    Reset Zoom
                  </button>
                </div>
              )}
            </div>

            {/* Right Dark "In this look" Panel */}
            <aside className="flex flex-col justify-between bg-obsidian p-6 text-white sm:p-8 lg:col-span-5">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-myntra">
                  In this look
                </p>
                <h2 className="mt-1 font-serif text-3xl font-medium">
                  {look.title}
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-white/70">
                  {look.description}
                </p>

                <div className="mt-6 space-y-2.5">
                  {lookEntries.map(({ slot, product }) => {
                    const active = focusedSlot === slot;
                    return (
                      <div
                        key={slot}
                        onMouseEnter={() => setFocusedSlot(slot)}
                        onClick={() => setFocusedSlot(slot)}
                        className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-3 transition-colors ${
                          active
                            ? "border-myntra bg-white/12"
                            : "border-white/10 bg-white/5 hover:border-white/30"
                        }`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={product.image}
                          alt={product.name}
                          className="h-14 w-12 shrink-0 rounded-xl bg-white/10 object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-myntra">
                            {slot}
                          </p>
                          <p className="truncate text-sm font-medium text-white">
                            {product.name}
                          </p>
                          <p className="text-[11px] text-white/60">
                            {product.brand} · {product.fitType} fit
                          </p>
                        </div>
                        <span className="shrink-0 text-xs font-semibold text-white">
                          {formatPaise(product.pricePaise)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="mt-6 border-t border-white/10 pt-5">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs uppercase tracking-[0.16em] text-white/60">
                    Complete Look Total
                  </span>
                  <span className="text-2xl font-semibold text-white">
                    {formatPaise(totalPaise)}
                  </span>
                </div>
                <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
                  <Link
                    href="/studio"
                    className="flex-1 rounded-full bg-myntra px-5 py-3 text-center text-xs font-semibold uppercase tracking-wider text-white hover:bg-white hover:text-obsidian"
                  >
                    Customize in Studio
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setMode("gallery");
                      setFocusedSlot(null);
                    }}
                    className="rounded-full border border-white/25 px-5 py-3 text-xs font-semibold uppercase tracking-wider text-white hover:border-white"
                  >
                    Back to Floor
                  </button>
                </div>
              </div>
            </aside>
          </div>
        )}
      </section>

      {/* BIZZJUMP KINETIC DARK SPOTLIGHT CARD */}
      <section className="overflow-hidden rounded-[2rem] bg-obsidian p-7 text-white shadow-xl sm:p-10 lg:p-12">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-myntra">
              <span className="h-1.5 w-1.5 rounded-full bg-myntra" />
              Kinetic Garment Spotlight
            </p>
            <h2 className="mt-3 font-serif text-3xl font-medium leading-tight sm:text-4xl">
              {swatch.title}
            </h2>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-white/70">
              Switch finishes live to preview fabric depth and tonal harmony before pairing inside the Outfit Builder.
            </p>

            {/* Colorway Pills */}
            <div className="mt-6 flex flex-wrap gap-2">
              {GEMINI_SPOTLIGHT_SWATCHES.map((item, idx) => {
                const active = idx === swatchIdx;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleSwatch(idx)}
                    className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all ${
                      active
                        ? "border-white bg-white text-obsidian"
                        : "border-white/20 bg-white/5 text-white/80 hover:border-white/50"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="h-2.5 w-2.5 rounded-full border border-black/15"
                      style={{ backgroundColor: item.hex }}
                    />
                    {item.label}
                  </button>
                );
              })}
            </div>

            <div className="mt-7 flex flex-wrap items-center gap-5">
              <div>
                <p className="text-2xl font-semibold text-white">
                  {formatPaise(swatch.pricePaise)}
                </p>
                <p className="text-[11px] font-medium" style={{ color: swatch.glow }}>
                  {swatch.fitHint}
                </p>
              </div>
              <Link
                href="/fit"
                className="rounded-full bg-myntra px-6 py-3 text-xs font-semibold uppercase tracking-wider text-white hover:bg-white hover:text-obsidian"
              >
                Check My Fit
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative mx-auto flex min-h-[360px] max-w-md items-center justify-center overflow-hidden rounded-[2rem] border border-white/10 bg-white/5 p-6">
              <div
                aria-hidden="true"
                className="ambient-orb absolute h-64 w-64 rounded-full opacity-40 blur-3xl"
                style={{ backgroundColor: swatch.hex }}
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={swatch.image}
                alt={swatch.title}
                className={`kinetic-img relative z-10 h-72 w-auto object-contain drop-shadow-2xl ${
                  swapping ? "kinetic-swap" : ""
                }`}
              />
              <div className="absolute bottom-4 left-4 right-4 z-20 flex items-center justify-between rounded-2xl border border-white/15 bg-obsidian/80 px-4 py-2.5 backdrop-blur-md">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.16em] text-white/60">
                    Active Finish
                  </p>
                  <p className="text-xs font-semibold text-white">{swatch.label}</p>
                </div>
                <span className="rounded-full border border-white/20 px-2.5 py-0.5 text-[10px] uppercase tracking-wider text-white/80">
                  Cutout PNG
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
