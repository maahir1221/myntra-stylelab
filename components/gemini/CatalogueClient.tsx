"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  addToCart,
  fetchProducts,
  isUuid,
} from "@/lib/gemini/api-client";
import { addDemoCartEntry } from "@/lib/gemini/client-store";
import { GEMINI_PRODUCTS, type GeminiProduct, type GeminiSlot } from "@/lib/gemini/data";
import { formatPaise } from "@/lib/money";
import type { ProductCategory, ProductDTO } from "@/types/domain";

type CatalogueProduct = GeminiProduct & {
  sizeIdsByLabel?: Record<string, string>;
};

const CATEGORY_TO_LABEL: Record<ProductCategory, string> = {
  top: "Tops",
  bottom: "Bottoms",
  footwear: "Footwear",
  accessory: "Accessories",
};

const CATEGORY_TO_SLOT: Record<ProductCategory, GeminiSlot> = {
  top: "top",
  bottom: "bottom",
  footwear: "footwear",
  accessory: "accessory",
};

function mapProductDto(dto: ProductDTO): CatalogueProduct {
  const stock: Record<string, number> = {};
  const sizeIdsByLabel: Record<string, string> = {};
  for (const s of dto.sizes) {
    stock[s.sizeLabel] = s.isAvailable ? s.stockQty : 0;
    sizeIdsByLabel[s.sizeLabel] = s.id;
  }
  return {
    id: dto.id,
    name: dto.title,
    brand: dto.brand,
    categoryLabel: CATEGORY_TO_LABEL[dto.category],
    backendCategory: dto.category,
    slot: CATEGORY_TO_SLOT[dto.category],
    occasion: dto.occasion,
    pricePaise: dto.pricePaise,
    fitType: dto.fitType,
    image: dto.imageUrl,
    rackImage: dto.imageUrl,
    stock,
    sizeIdsByLabel,
  };
}

export function CatalogueClient() {
  const [products, setProducts] = useState<CatalogueProduct[]>(GEMINI_PRODUCTS);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [occasion, setOccasion] = useState("All");
  const [size, setSize] = useState("All");
  const [maxBudget, setMaxBudget] = useState(10000);
  const [sort, setSort] = useState<"featured" | "price_asc" | "price_desc">("featured");
  const [pdp, setPdp] = useState<CatalogueProduct | null>(null);
  const [selectedSize, setSelectedSize] = useState("M");
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchProducts({ limit: 50 }).then((res) => {
      if (active && res.ok && res.data.items.length > 0) {
        setProducts(res.data.items.map(mapProductDto));
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const categories = ["All", "Tops", "Layers", "Bottoms", "Footwear", "Accessories"];
  const occasions = ["All", "Casual", "Ethnic", "Party", "Office"];
  const sizes = ["All", "S", "M", "L", "XL"];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = products.filter((p) => {
      if (q && !`${p.name} ${p.brand} ${p.categoryLabel} ${p.occasion}`.toLowerCase().includes(q)) {
        return false;
      }
      if (category !== "All" && p.categoryLabel !== category) return false;
      if (occasion !== "All" && p.occasion !== occasion.toLowerCase()) return false;
      if (size !== "All" && (p.stock[size] ?? 0) <= 0) return false;
      if (p.pricePaise > maxBudget * 100) return false;
      return true;
    });
    if (sort === "price_asc") return [...list].sort((a, b) => a.pricePaise - b.pricePaise);
    if (sort === "price_desc") return [...list].sort((a, b) => b.pricePaise - a.pricePaise);
    return list;
  }, [products, search, category, occasion, size, maxBudget, sort]);

  const handleAdd = async (product: CatalogueProduct, sizeLabel: string) => {
    const productSizeId = product.sizeIdsByLabel?.[sizeLabel];
    if (isUuid(product.id) && productSizeId && isUuid(productSizeId)) {
      const res = await addToCart({
        productId: product.id,
        productSizeId,
        quantity: 1,
      });
      if (res.ok) {
        setNotice(`Added "${product.name}" (Size ${sizeLabel}) to your Bag.`);
        return;
      }
      if (res.status !== 401 && res.status !== 503 && res.status !== 0) {
        setNotice(res.message);
        return;
      }
    }
    addDemoCartEntry({
      productId: product.id,
      title: product.name,
      brand: product.brand,
      imageUrl: product.image,
      sizeLabel,
      unitPricePaise: product.pricePaise,
      quantity: 1,
    });
    setNotice(`Added "${product.name}" (Size ${sizeLabel}) to your Bag.`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-myntra">
            Curated Storefront
          </p>
          <h1 className="mt-1 font-serif text-4xl font-medium text-obsidian">
            Fashion Catalogue
          </h1>
          <p className="mt-1 text-sm text-warmgray">
            Showing {filtered.length} of {products.length} pieces.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setSearch("");
            setCategory("All");
            setOccasion("All");
            setSize("All");
            setMaxBudget(10000);
            setSort("featured");
          }}
          className="text-xs font-semibold text-obsidian underline underline-offset-4 hover:text-myntra"
        >
          Reset Filters
        </button>
      </div>

      {/* Filter Bar */}
      <section className="space-y-4 rounded-3xl border border-black/10 bg-white p-5 shadow-sm">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search shirts, blazers, loafers..."
            className="rounded-xl border border-black/15 bg-stonebg/50 px-3.5 py-2.5 text-xs text-obsidian focus:border-obsidian focus:outline-none"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-xl border border-black/15 bg-stonebg/50 px-3 py-2.5 text-xs font-medium text-obsidian"
          >
            {categories.map((c) => (
              <option key={c} value={c}>
                {c === "All" ? "All Categories" : c}
              </option>
            ))}
          </select>
          <select
            value={occasion}
            onChange={(e) => setOccasion(e.target.value)}
            className="rounded-xl border border-black/15 bg-stonebg/50 px-3 py-2.5 text-xs font-medium text-obsidian"
          >
            {occasions.map((o) => (
              <option key={o} value={o}>
                {o === "All" ? "All Occasions" : o}
              </option>
            ))}
          </select>
          <select
            value={size}
            onChange={(e) => setSize(e.target.value)}
            className="rounded-xl border border-black/15 bg-stonebg/50 px-3 py-2.5 text-xs font-medium text-obsidian"
          >
            {sizes.map((s) => (
              <option key={s} value={s}>
                {s === "All" ? "All Sizes" : `In Stock: ${s}`}
              </option>
            ))}
          </select>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as typeof sort)}
            className="rounded-xl border border-black/15 bg-stonebg/50 px-3 py-2.5 text-xs font-medium text-obsidian"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-4 border-t border-black/10 pt-3">
          <span className="text-xs font-semibold text-obsidian">
            Max Budget: {formatPaise(maxBudget * 100)}
          </span>
          <input
            type="range"
            min={500}
            max={10000}
            step={250}
            value={maxBudget}
            onChange={(e) => setMaxBudget(Number(e.target.value))}
            className="h-1.5 flex-1 accent-myntra"
          />
        </div>
      </section>

      {notice && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-myntra/25 bg-[#fff2f6] px-4 py-3 text-xs text-obsidian"
        >
          <span>{notice}</span>
          <Link href="/cart" className="font-semibold text-myntra underline underline-offset-2">
            Open Bag →
          </Link>
        </div>
      )}

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-black/10 bg-white p-14 text-center">
          <p className="font-serif text-2xl text-obsidian">No matching products</p>
          <p className="mt-1 text-xs text-warmgray">
            Try adjusting your search, size availability, or budget slider.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {filtered.map((product) => {
            const availSizes = Object.entries(product.stock).filter(([, q]) => q > 0);
            const firstSize = availSizes[0]?.[0] ?? "M";
            return (
              <article
                key={product.id}
                className="group flex flex-col overflow-hidden rounded-3xl border border-black/10 bg-white transition-shadow hover:shadow-lg"
              >
                <button
                  type="button"
                  onClick={() => {
                    setPdp(product);
                    setSelectedSize(firstSize);
                  }}
                  className="relative aspect-[3/4] overflow-hidden bg-stonebg text-left"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={product.image}
                    alt={product.name}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-obsidian backdrop-blur-sm">
                    {product.occasion}
                  </span>
                </button>
                <div className="flex flex-1 flex-col p-4">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-warmgray">
                    {product.brand}
                  </p>
                  <h2 className="mt-0.5 truncate font-serif text-lg font-medium text-obsidian">
                    {product.name}
                  </h2>
                  <p className="mt-1 text-sm font-semibold text-myntra">
                    {formatPaise(product.pricePaise)}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {availSizes.slice(0, 4).map(([lbl]) => (
                      <span
                        key={lbl}
                        className="rounded-md border border-black/10 px-1.5 py-0.5 text-[10px] font-medium text-warmgray"
                      >
                        {lbl}
                      </span>
                    ))}
                  </div>
                  <div className="mt-4 flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleAdd(product, firstSize)}
                      className="flex-1 rounded-full bg-obsidian py-2 text-[11px] font-semibold text-white hover:bg-myntra"
                    >
                      Add to Bag
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPdp(product);
                        setSelectedSize(firstSize);
                      }}
                      className="rounded-full border border-black/15 px-3 py-2 text-[11px] font-semibold text-obsidian hover:border-obsidian"
                    >
                      Quick View
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* PDP Modal */}
      {pdp && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
          onClick={() => setPdp(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="grid max-h-[90vh] w-full max-w-3xl grid-cols-1 overflow-y-auto rounded-3xl bg-white shadow-2xl md:grid-cols-2"
          >
            <div className="aspect-[3/4] bg-stonebg md:aspect-auto">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={pdp.image}
                alt={pdp.name}
                className="h-full w-full object-cover"
              />
            </div>
            <div className="flex flex-col justify-between p-6 sm:p-7">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-myntra">
                    {pdp.brand} · {pdp.categoryLabel}
                  </p>
                  <button
                    type="button"
                    onClick={() => setPdp(null)}
                    className="rounded-full border border-black/10 px-2.5 py-1 text-xs font-semibold hover:bg-stonebg"
                  >
                    Close
                  </button>
                </div>
                <h3 className="mt-2 font-serif text-3xl font-medium text-obsidian">
                  {pdp.name}
                </h3>
                <p className="mt-2 text-2xl font-semibold text-obsidian">
                  {formatPaise(pdp.pricePaise)}
                </p>
                <p className="mt-3 text-xs capitalize text-warmgray">
                  Occasion: {pdp.occasion} · Cut: {pdp.fitType} fit
                </p>

                <div className="mt-5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-obsidian">
                    Select Size
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {Object.entries(pdp.stock).map(([lbl, qty]) => (
                      <button
                        key={lbl}
                        type="button"
                        disabled={qty <= 0}
                        onClick={() => setSelectedSize(lbl)}
                        className={`min-w-[3rem] rounded-xl border px-3 py-2 text-xs font-semibold ${
                          qty <= 0
                            ? "cursor-not-allowed border-black/10 text-warmgray/40 line-through"
                            : selectedSize === lbl
                              ? "border-obsidian bg-obsidian text-white"
                              : "border-black/15 text-obsidian hover:border-obsidian"
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-6 space-y-2.5">
                <button
                  type="button"
                  onClick={() => {
                    handleAdd(pdp, selectedSize);
                    setPdp(null);
                  }}
                  className="w-full rounded-full bg-myntra py-3 text-xs font-semibold uppercase tracking-wider text-white hover:bg-myntraDark"
                >
                  Add Size {selectedSize} to Bag
                </button>
                <Link
                  href="/fit"
                  className="block w-full rounded-full border border-black/15 py-2.5 text-center text-xs font-semibold uppercase tracking-wider text-obsidian hover:border-obsidian"
                >
                  Check Size with Fit Advisor
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
