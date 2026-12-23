"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { FashionMannequin3D } from "@/components/studio/FashionMannequin3D";
import { createOutfit, isUuid } from "@/lib/gemini/api-client";
import {
  addDemoCartEntry,
  createDemoSavedOutfit,
} from "@/lib/gemini/client-store";
import {
  GEMINI_PRODUCTS,
  type GeminiProduct,
  type GeminiSlot,
} from "@/lib/gemini/data";
import { formatPaise } from "@/lib/money";

const SLOT_META: Array<{ key: GeminiSlot; num: string; label: string }> = [
  { key: "top", num: "01", label: "Top" },
  { key: "bottom", num: "02", label: "Bottom" },
  { key: "layer", num: "03", label: "Layer" },
  { key: "footwear", num: "04", label: "Footwear" },
  { key: "accessory", num: "05", label: "Accessory" },
];

const DEFAULT_MOOD_POS: Record<GeminiSlot, { x: number; y: number; r: number }> = {
  top: { x: 24, y: 20, r: -2 },
  bottom: { x: 200, y: 150, r: 2 },
  layer: { x: 200, y: 18, r: 3 },
  footwear: { x: 28, y: 250, r: -3 },
  accessory: { x: 350, y: 230, r: 4 },
};

export function OutfitStudioClient() {
  const [activeSlot, setActiveSlot] = useState<GeminiSlot>("top");
  const [viewMode, setViewMode] = useState<"slots" | "moodboard">("slots");
  const [selection, setSelection] = useState<Partial<Record<GeminiSlot, GeminiProduct>>>({
    top: GEMINI_PRODUCTS.find((p) => p.slot === "top"),
    bottom: GEMINI_PRODUCTS.find((p) => p.slot === "bottom"),
    layer: GEMINI_PRODUCTS.find((p) => p.slot === "layer"),
    footwear: GEMINI_PRODUCTS.find((p) => p.slot === "footwear"),
  });

  const [title, setTitle] = useState("Gallery Minimalist Edit");
  const [occasion, setOccasion] = useState("Office");
  const [notice, setNotice] = useState<string | null>(null);
  const [shareUrl, setShareUrl] = useState<string | null>(null);

  // Moodboard free-drag state
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [positions, setPositions] = useState(DEFAULT_MOOD_POS);
  const [dragging, setDragging] = useState<GeminiSlot | null>(null);
  const offsetRef = useRef({ dx: 0, dy: 0 });

  const railProducts = GEMINI_PRODUCTS.filter((p) => p.slot === activeSlot);
  const equipped = SLOT_META.map((s) => ({
    ...s,
    product: selection[s.key] ?? null,
  }));
  const selectedItems = equipped.filter(
    (e): e is typeof e & { product: GeminiProduct } => e.product !== null
  );
  const totalPaise = selectedItems.reduce((sum, e) => sum + e.product.pricePaise, 0);

  const handleSave = async () => {
    if (!selection.top || !selection.bottom) {
      setNotice("Select at least a Top and a Bottom to save this outfit.");
      return;
    }
    if (isUuid(selection.top.id) && isUuid(selection.bottom.id)) {
      const apiItems = selectedItems
        .filter((e) => e.key !== "layer" && isUuid(e.product.id))
        .map((e) => ({
          slot: e.key as "top" | "bottom" | "footwear" | "accessory",
          productId: e.product.id,
        }));
      const validOccasions = ["casual", "ethnic", "party", "office"] as const;
      const safeOccasion = validOccasions.includes(
        occasion as (typeof validOccasions)[number]
      )
        ? (occasion as (typeof validOccasions)[number])
        : "casual";
      const res = await createOutfit({
        title,
        occasion: safeOccasion,
        visibility: "unlisted",
        items: apiItems,
      });
      if (res.ok) {
        const url = res.data.outfit.shareUrl
          ? `${window.location.origin}${res.data.outfit.shareUrl}`
          : `${window.location.origin}/outfits/shared/${res.data.outfit.shareToken}`;
        setShareUrl(url);
        setNotice(`Saved "${res.data.outfit.title}" to your outfits.`);
        return;
      }
      if (res.status !== 401 && res.status !== 503 && res.status !== 0) {
        setNotice(res.message);
        return;
      }
    }
    const saved = createDemoSavedOutfit({
      title,
      occasion,
      totalPricePaise: totalPaise,
      items: selectedItems.map((e) => ({
        slot: e.key,
        productId: e.product.id,
        title: e.product.name,
        brand: e.product.brand,
        image: e.product.image,
        pricePaise: e.product.pricePaise,
      })),
    });
    const url = `${window.location.origin}/outfits/shared/${saved.shareToken}?preview=mock`;
    setShareUrl(url);
    setNotice(`Saved "${title}" locally.`);
  };

  const handleAddAllToBag = () => {
    for (const entry of selectedItems) {
      addDemoCartEntry({
        productId: entry.product.id,
        title: entry.product.name,
        brand: entry.product.brand,
        imageUrl: entry.product.image,
        sizeLabel: Object.keys(entry.product.stock)[1] ?? "M",
        unitPricePaise: entry.product.pricePaise,
        quantity: 1,
      });
    }
    setNotice(`Added ${selectedItems.length} pieces from this outfit to your Bag.`);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>, slot: GeminiSlot) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    offsetRef.current = {
      dx: e.clientX - rect.left - positions[slot].x,
      dy: e.clientY - rect.top - positions[slot].y,
    };
    setDragging(slot);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>, slot: GeminiSlot) => {
    if (dragging !== slot) return;
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = Math.max(0, Math.min(rect.width - 140, e.clientX - rect.left - offsetRef.current.dx));
    const y = Math.max(0, Math.min(rect.height - 180, e.clientY - rect.top - offsetRef.current.dy));
    setPositions((prev) => ({ ...prev, [slot]: { ...prev[slot], x: Math.round(x), y: Math.round(y) } }));
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-myntra">
            ORZR Hanging Rail · Outfit Studio
          </p>
          <h1 className="mt-1 font-serif text-4xl font-medium text-obsidian">
            Outfit Builder Studio
          </h1>
          <p className="mt-1 text-sm text-warmgray">
            Equip garments from the swaying rail, toggle between Structured Slots and the Free-Move Moodboard, then save or share your look.
          </p>
        </div>

        <div className="inline-flex rounded-full border border-black/10 bg-white p-1">
          <button
            type="button"
            onClick={() => setViewMode("slots")}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
              viewMode === "slots"
                ? "bg-obsidian text-white"
                : "text-warmgray hover:text-obsidian"
            }`}
          >
            Structured Slots
          </button>
          <button
            type="button"
            onClick={() => setViewMode("moodboard")}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
              viewMode === "moodboard"
                ? "bg-obsidian text-white"
                : "text-warmgray hover:text-obsidian"
            }`}
          >
            Free-Move Moodboard
          </button>
        </div>
      </div>

      {/* ORZR HANGING GARMENT RAIL */}
      <section className="rounded-3xl border border-black/10 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {SLOT_META.map((slot) => {
              const active = activeSlot === slot.key;
              return (
                <button
                  key={slot.key}
                  type="button"
                  onClick={() => setActiveSlot(slot.key)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-obsidian text-white"
                      : "border border-black/10 bg-stonebg text-obsidian hover:border-obsidian"
                  }`}
                >
                  {slot.num} · {slot.label}
                </button>
              );
            })}
          </div>
          <span className="text-xs text-warmgray">
            {railProducts.length} garments on rail
          </span>
        </div>

        <div className="relative mt-4 rounded-2xl bg-stonebg/80 px-4 pb-5 pt-7">
          <div
            aria-hidden="true"
            className="rail-track absolute left-4 right-4 top-4 h-2.5 rounded-full"
          />
          <div className="no-scrollbar flex gap-5 overflow-x-auto pb-2 pt-2">
            {railProducts.map((product) => {
              const equippedHere = selection[activeSlot]?.id === product.id;
              return (
                <button
                  key={product.id}
                  type="button"
                  onClick={() =>
                    setSelection((prev) => ({ ...prev, [activeSlot]: product }))
                  }
                  className="hanger-item flex w-40 shrink-0 flex-col items-center text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-myntra"
                >
                  <span
                    aria-hidden="true"
                    className="-mt-3 h-4 w-3.5 rounded-t-full border-2 border-b-0 border-warmgray"
                  />
                  <span
                    aria-hidden="true"
                    className="h-2 w-28 rounded-full bg-obsidian shadow-sm"
                  />
                  <div
                    className={`mt-1 w-full overflow-hidden rounded-2xl border bg-white p-1.5 shadow-md ${
                      equippedHere
                        ? "border-myntra ring-2 ring-myntra/30"
                        : "border-black/10"
                    }`}
                  >
                    <div className="relative aspect-[3/4] overflow-hidden rounded-xl bg-stonebg">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={product.rackImage}
                        alt={product.name}
                        className="h-full w-full object-cover"
                      />
                      {equippedHere && (
                        <span className="absolute left-2 top-2 rounded-full bg-myntra px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-white">
                          Equipped
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 truncate px-1 text-[10px] font-semibold uppercase tracking-wider text-warmgray">
                      {product.brand}
                    </p>
                    <p className="truncate px-1 text-xs font-semibold text-obsidian">
                      {product.name}
                    </p>
                    <p className="px-1 pb-0.5 text-xs font-semibold text-myntra">
                      {formatPaise(product.pricePaise)}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Builder Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Canvas */}
        <div className="lg:col-span-8">
          {viewMode === "slots" ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {equipped.map(({ key, num, label, product }) => (
                <div
                  key={key}
                  onClick={() => setActiveSlot(key)}
                  className={`cursor-pointer rounded-3xl border bg-white p-4 transition-all ${
                    activeSlot === key
                      ? "border-myntra ring-2 ring-myntra/20"
                      : "border-black/10 hover:border-obsidian/40"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-myntra">
                      {num} · {label}
                    </span>
                    {product && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelection((prev) => {
                            const next = { ...prev };
                            delete next[key];
                            return next;
                          });
                        }}
                        className="text-[10px] font-medium text-warmgray hover:text-myntra"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  {product ? (
                    <div className="mt-3">
                      <div className="aspect-[3/4] overflow-hidden rounded-2xl bg-stonebg">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={product.image}
                          alt={product.name}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <p className="mt-2 truncate text-xs font-semibold text-obsidian">
                        {product.name}
                      </p>
                      <p className="text-[11px] text-warmgray">
                        {product.brand} · {formatPaise(product.pricePaise)}
                      </p>
                    </div>
                  ) : (
                    <div className="mt-3 flex aspect-[3/4] items-center justify-center rounded-2xl border border-dashed border-black/15 bg-stonebg/50 p-4 text-center text-xs text-warmgray">
                      Click to pick a {label.toLowerCase()} from the rail
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-3xl border border-black/10 bg-white p-4">
              <div className="mb-3 flex items-center justify-between">
                <p className="text-xs font-semibold text-obsidian">
                  Drag garments freely on the editorial dot-grid stage
                </p>
                <button
                  type="button"
                  onClick={() => setPositions(DEFAULT_MOOD_POS)}
                  className="rounded-full border border-black/15 px-3 py-1 text-[11px] font-semibold text-obsidian hover:bg-obsidian hover:text-white"
                >
                  Reset Board
                </button>
              </div>
              <div
                ref={stageRef}
                className="studio-grid relative h-[480px] w-full overflow-hidden rounded-2xl border border-black/10 bg-stonebg/70"
              >
                {selectedItems.map(({ key, label, product }) => {
                  const pos = positions[key];
                  return (
                    <div
                      key={key}
                      onPointerDown={(e) => handlePointerDown(e, key)}
                      onPointerMove={(e) => handlePointerMove(e, key)}
                      onPointerUp={() => setDragging(null)}
                      onPointerCancel={() => setDragging(null)}
                      style={{
                        transform: `translate(${pos.x}px, ${pos.y}px) rotate(${dragging === key ? 0 : pos.r}deg)`,
                      }}
                      className={`movable-card absolute w-36 rounded-2xl border border-black/10 bg-white p-2 shadow-lg ${
                        dragging === key ? "is-dragging" : ""
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={product.image}
                        alt={product.name}
                        draggable={false}
                        className="aspect-[3/4] w-full rounded-xl object-cover"
                      />
                      <p className="mt-1 text-[9px] font-semibold uppercase tracking-wider text-myntra">
                        {label}
                      </p>
                      <p className="truncate text-[11px] font-semibold text-obsidian">
                        {product.name}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Right Summary Panel */}
        <aside className="lg:col-span-4">
          <div className="sticky top-24 space-y-5 rounded-3xl border border-black/10 bg-white p-6 shadow-sm">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-myntra">
                Outfit Summary
              </p>
              <h2 className="mt-1 font-serif text-2xl font-medium text-obsidian">
                Your Curated Look
              </h2>
            </div>

            <div className="space-y-3">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-warmgray">
                Look Title
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-black/15 bg-stonebg/50 px-3 py-2 text-sm font-normal text-obsidian"
                />
              </label>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-warmgray">
                Occasion
                <select
                  value={occasion}
                  onChange={(e) => setOccasion(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-black/15 bg-stonebg/50 px-3 py-2 text-sm font-normal text-obsidian"
                >
                  <option>Office</option>
                  <option>Casual</option>
                  <option>Ethnic</option>
                  <option>Party</option>
                </select>
              </label>
            </div>

            {/* Qualitative Harmony Note (No Fabricated Numeric Scores) */}
            <div className="rounded-2xl bg-stonebg p-4 text-xs">
              <p className="font-semibold uppercase tracking-[0.14em] text-obsidian">
                Qualitative Harmony
              </p>
              <p className="mt-1.5 text-warmgray">
                {selectedItems.length >= 3
                  ? `Balanced ${occasion.toLowerCase()} silhouette combining ${selectedItems.map((i) => i.label.toLowerCase()).join(", ")}.`
                  : "Add at least 3 pieces for a complete outfit harmony check."}
              </p>
            </div>

            <div className="border-t border-black/10 pt-4">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-warmgray">
                  Combined Price
                </span>
                <span className="text-2xl font-semibold text-obsidian">
                  {formatPaise(totalPaise)}
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-warmgray">
                Integer INR paise · {selectedItems.length} pieces equipped
              </p>
            </div>

            {notice && (
              <p
                role="status"
                className="rounded-xl border border-myntra/25 bg-[#fff2f6] px-3 py-2 text-xs text-obsidian"
              >
                {notice}
              </p>
            )}

            {shareUrl && (
              <div className="rounded-xl bg-obsidian p-3 text-[11px] text-white/85 break-all">
                <p className="mb-1 text-[9px] font-semibold uppercase tracking-wider text-myntra">
                  Shareable Link
                </p>
                {shareUrl}
              </div>
            )}

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={handleAddAllToBag}
                className="w-full rounded-full bg-myntra px-6 py-3 text-xs font-semibold uppercase tracking-wider text-white hover:bg-myntraDark"
              >
                Add Complete Look to Bag
              </button>
              <button
                type="button"
                onClick={handleSave}
                className="w-full rounded-full bg-obsidian px-6 py-3 text-xs font-semibold uppercase tracking-wider text-white hover:bg-myntra"
              >
                Save &amp; Generate Share Link
              </button>
              <Link
                href="/outfits"
                className="block w-full rounded-full border border-black/15 px-6 py-2.5 text-center text-xs font-semibold uppercase tracking-wider text-obsidian hover:border-obsidian"
              >
                View Saved Outfits
              </Link>
            </div>
          </div>
        </aside>
      </div>

      {/* Interactive 3D Fashion Showroom Mannequin (placed below Drop/Click builder) */}
      <section className="space-y-3 pt-2">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-myntra">
              3D Showroom Stage
            </p>
            <h2 className="mt-0.5 font-serif text-2xl font-medium text-obsidian sm:text-3xl">
              Full-Body Mannequin Preview
            </h2>
          </div>
          <p className="text-xs text-warmgray">
            Temporary porcelain figure with 2D garment strip until compatible 3D garment meshes are added
          </p>
        </div>
        <FashionMannequin3D
          equippedItems={selectedItems.map((entry) => ({
            slot: entry.key,
            title: entry.product.name,
            imageUrl: entry.product.image,
            colorHex:
              entry.key === "top"
                ? "#334257"
                : entry.key === "layer"
                  ? "#2B292D"
                  : entry.key === "bottom"
                    ? "#44474D"
                    : entry.key === "footwear"
                      ? "#F1EFEA"
                      : undefined,
          }))}
        />
      </section>
    </div>
  );
}
