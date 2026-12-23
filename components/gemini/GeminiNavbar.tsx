"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import {
  getCartBadgeSnapshot,
  getServerCartBadgeSnapshot,
  subscribeCartBadge,
} from "@/lib/gemini/client-store";

const NAV_ITEMS = [
  { label: "Runway Studio", href: "/" },
  { label: "Outfit Builder", href: "/studio" },
  { label: "Catalogue", href: "/shop" },
  { label: "Fit Advisor", href: "/fit" },
  { label: "Orders & Insights", href: "/insights" },
];

export function GeminiNavbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const cartCount = useSyncExternalStore(
    subscribeCartBadge,
    getCartBadgeSnapshot,
    getServerCartBadgeSnapshot
  );

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <header className="sticky top-0 z-40 border-b border-black/10 bg-stonebg/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        {/* Brand */}
        <Link
          href="/"
          aria-label="StyleLab / Myntra Home"
          className="flex shrink-0 items-baseline gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-myntra"
        >
          <span className="font-display text-lg uppercase leading-none tracking-[0.04em] sm:text-xl">
            <span className="text-[#2E1A3E]">STYLE</span>
            <span className="text-[#B84A71]">LAB</span>
          </span>
          <span className="hidden items-baseline gap-2 text-[11px] font-medium uppercase leading-none tracking-[0.22em] text-[#5E5A58] sm:inline-flex">
            <span aria-hidden="true">/</span>
            <span>MYNTRA</span>
          </span>
        </Link>

        {/* Desktop Pill Nav */}
        <nav
          aria-label="Primary"
          className="hidden items-center gap-1 rounded-full border border-black/10 bg-white/75 p-1 lg:flex"
        >
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-myntra ${
                  active
                    ? "bg-obsidian text-white shadow-sm"
                    : "text-obsidian/75 hover:bg-black/5 hover:text-obsidian"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Utility Actions */}
        <div className="flex items-center gap-2">
          <Link
            href="/outfits"
            className="hidden rounded-full border border-black/10 bg-white px-3.5 py-1.5 text-xs font-semibold text-obsidian transition-colors hover:border-myntra hover:text-myntra sm:inline-flex"
          >
            Saved
          </Link>
          <Link
            href="/cart"
            className="inline-flex items-center gap-1.5 rounded-full bg-myntra px-4 py-1.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-myntraDark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-myntra"
          >
            Bag
            <span className="inline-flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-white/25 px-1 text-[10px]">
              {cartCount}
            </span>
          </Link>
          <button
            type="button"
            aria-label="Toggle mobile menu"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-black/10 bg-white text-obsidian lg:hidden"
          >
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
            >
              {mobileOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 7h16M4 12h16M4 17h16" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile Nav Drawer */}
      {mobileOpen && (
        <div className="border-t border-black/10 bg-stonebg px-4 py-3 lg:hidden">
          <nav aria-label="Mobile" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {NAV_ITEMS.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`rounded-xl border px-3 py-2 text-center text-xs font-semibold ${
                    active
                      ? "border-obsidian bg-obsidian text-white"
                      : "border-black/10 bg-white text-obsidian"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/orders"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl border border-black/10 bg-white px-3 py-2 text-center text-xs font-semibold text-obsidian"
            >
              Orders
            </Link>
            <Link
              href="/outfits"
              onClick={() => setMobileOpen(false)}
              className="rounded-xl border border-black/10 bg-white px-3 py-2 text-center text-xs font-semibold text-obsidian"
            >
              Saved Outfits
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
