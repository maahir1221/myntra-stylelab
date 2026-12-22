"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCart } from "@/lib/cart/cart-context";
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";

interface NavItem {
  readonly id: string;
  readonly label: string;
  readonly href?: string;
  readonly statusMessage?: string;
}

const PRIMARY_NAV_ITEMS: readonly NavItem[] = [
  {
    id: "shop",
    label: "Shop",
    href: "/catalogue",
  },
  {
    id: "discover",
    label: "Discover",
    statusMessage: "Discover curation launches in the next editorial phase.",
  },
  {
    id: "women",
    label: "Women",
    statusMessage: "Womenswear catalogue launches in the next phase.",
  },
  {
    id: "men",
    label: "Men",
    statusMessage: "Menswear catalogue launches in the next phase.",
  },
  {
    id: "studio",
    label: "Studio",
    statusMessage: "Trending Now campaign studio launches in the next phase.",
  },
  {
    id: "stylelab",
    label: "StyleLab",
    statusMessage:
      "Smart Outfit Builder and Size-Confidence Fit Advisor arrive soon.",
  },
];

function MenuIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="square"
      aria-hidden="true"
    >
      <line x1="3" y1="8" x2="21" y2="8" />
      <line x1="3" y1="16" x2="21" y2="16" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="square"
      aria-hidden="true"
    >
      <line x1="5" y1="5" x2="19" y2="19" />
      <line x1="19" y1="5" x2="5" y2="19" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="square"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="7" />
      <line x1="16.5" y1="16.5" x2="21" y2="21" />
    </svg>
  );
}

function AccountIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="square"
      aria-hidden="true"
    >
      <circle cx="12" cy="8" r="4" />
      <path d="M4.5 20c1.4-4 4.2-6 7.5-6s6.1 2 7.5 6" />
    </svg>
  );
}

function WishlistIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinejoin="miter"
      aria-hidden="true"
    >
      <path d="M12 20.4l-1.2-1.1C5.4 14.5 2.5 11.9 2.5 8.5 2.5 5.8 4.6 3.7 7.2 3.7c1.7 0 3.4.9 4.8 2.4 1.4-1.5 3.1-2.4 4.8-2.4 2.6 0 4.7 2.1 4.7 4.8 0 3.4-2.9 6-8.3 10.8L12 20.4z" />
    </svg>
  );
}

function BagIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="square"
      aria-hidden="true"
    >
      <path d="M5.5 8h13l1 12.5H4.5L5.5 8z" />
      <path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
    </svg>
  );
}

function BrandWordmark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <span
        className={
          compact
            ? "font-poster text-[15px] uppercase leading-none tracking-[-0.03em] text-eggplant"
            : "font-poster text-[17px] uppercase leading-none tracking-[-0.035em] text-eggplant"
        }
      >
        Style<span className="text-raspberry">Lab</span>
      </span>
      <span className="hidden text-[9px] font-semibold uppercase tracking-[0.18em] text-ink-muted sm:inline">
        / Myntra
      </span>
    </span>
  );
}

export function SiteHeader() {
  const pathname = usePathname();
  const { itemCount, isHydrated } = useCart();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const displayedBagCount = isHydrated ? itemCount : 0;
  const bagAriaLabel = `Shopping bag, ${displayedBagCount} ${displayedBagCount === 1 ? "item" : "items"}`;
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeNotice, setActiveNotice] = useState<string | null>(null);

  const drawerId = useId();
  const drawerTitleId = useId();
  const searchPanelId = useId();
  const searchInputId = useId();

  const menuTriggerRef = useRef<HTMLButtonElement>(null);
  const drawerCloseRef = useRef<HTMLButtonElement>(null);
  const drawerPanelRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const desktopSearchTriggerRef = useRef<HTMLButtonElement>(null);
  const mobileSearchTriggerRef = useRef<HTMLButtonElement>(null);

  // Reset transient overlays when route hides under Next.js 16 <Activity>.
  useLayoutEffect(() => {
    return () => {
      setIsMenuOpen(false);
      setIsSearchOpen(false);
      setActiveNotice(null);
    };
  }, []);

  // Lock background scroll and manage focus for mobile navigation drawer.
  useEffect(() => {
    if (!isMenuOpen) return;

    const previousOverflow = document.body.style.overflow;
    const previousModalAttr = document.documentElement.dataset.modalOpen;
    document.body.style.overflow = "hidden";
    document.documentElement.dataset.modalOpen = "true";

    drawerCloseRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setIsMenuOpen(false);
        menuTriggerRef.current?.focus();
        return;
      }

      if (event.key === "Tab" && drawerPanelRef.current) {
        const focusable = drawerPanelRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        if (focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      if (previousModalAttr === undefined) {
        delete document.documentElement.dataset.modalOpen;
      } else {
        document.documentElement.dataset.modalOpen = previousModalAttr;
      }
    };
  }, [isMenuOpen]);

  // Focus input and support Escape dismissal when visual search bar opens.
  useEffect(() => {
    if (!isSearchOpen) return;

    searchInputRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setIsSearchOpen(false);
        const isDesktop = window.matchMedia("(min-width: 1024px)").matches;
        if (isDesktop) {
          desktopSearchTriggerRef.current?.focus();
        } else {
          mobileSearchTriggerRef.current?.focus();
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isSearchOpen]);

  function openMenu() {
    setIsSearchOpen(false);
    setIsMenuOpen(true);
  }

  function closeMenu() {
    setIsMenuOpen(false);
    menuTriggerRef.current?.focus();
  }

  function toggleSearch() {
    setIsMenuOpen(false);
    setActiveNotice(null);
    setIsSearchOpen((open) => !open);
  }

  function showPlaceholderNotice(message: string) {
    setIsSearchOpen(false);
    setIsMenuOpen(false);
    setActiveNotice(message);
  }

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = searchQuery.trim();
    setActiveNotice(
      trimmed
        ? `Search for "${trimmed}" will connect when the catalogue launches.`
        : "Catalogue search launches in an upcoming phase.",
    );
  }

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-border-subtle bg-cream/95 text-espresso">
        <div className="mx-auto flex h-[56px] w-full max-w-content items-center justify-between px-5 md:px-10 lg:h-[60px] lg:px-12 xl:px-16">
          {/* Mobile: Menu trigger */}
          <div className="flex items-center lg:hidden">
            <button
              ref={menuTriggerRef}
              type="button"
              onClick={openMenu}
              aria-label="Open navigation menu"
              aria-expanded={isMenuOpen}
              aria-controls={drawerId}
              className="-ml-2.5 inline-flex h-11 w-11 items-center justify-center text-eggplant transition-colors duration-200 hover:text-raspberry-deep"
            >
              <MenuIcon />
            </button>
          </div>

          {/* Brand Wordmark */}
          <Link
            href="/"
            aria-label="Myntra StyleLab Home"
            onClick={() => {
              setActiveNotice(null);
              setIsSearchOpen(false);
            }}
            className="inline-flex items-center py-1 transition-opacity duration-200 hover:opacity-80"
          >
            <span className="lg:hidden">
              <BrandWordmark compact />
            </span>
            <span className="hidden lg:inline-flex">
              <BrandWordmark />
            </span>
          </Link>

          {/* Desktop Center Navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-7 lg:flex xl:gap-9"
          >
            {PRIMARY_NAV_ITEMS.map((item) => {
              const isActive = item.href
                ? pathname === item.href ||
                  pathname.startsWith(`${item.href}/`)
                : false;

              if (item.href) {
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    onClick={() => {
                      setActiveNotice(null);
                      setIsSearchOpen(false);
                    }}
                    className={`relative py-2 text-[11px] font-semibold uppercase tracking-[0.12em] transition-colors duration-200 hover:text-raspberry-deep after:absolute after:bottom-1 after:left-0 after:h-[2px] after:w-full after:origin-left after:bg-raspberry after:transition-transform after:duration-200 after:ease-out hover:after:scale-x-100 ${
                      isActive
                        ? "text-raspberry-deep after:scale-x-100"
                        : "text-espresso after:scale-x-0"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              }

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() =>
                    item.statusMessage &&
                    showPlaceholderNotice(item.statusMessage)
                  }
                  className="relative py-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-espresso transition-colors duration-200 hover:text-raspberry-deep after:absolute after:bottom-1 after:left-0 after:h-[2px] after:w-full after:origin-left after:scale-x-0 after:bg-raspberry after:transition-transform after:duration-200 after:ease-out hover:after:scale-x-100"
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Desktop Right Utilities */}
          <div className="hidden items-center gap-1 lg:flex">
            <button
              ref={desktopSearchTriggerRef}
              type="button"
              onClick={toggleSearch}
              aria-label="Search"
              aria-expanded={isSearchOpen}
              aria-controls={searchPanelId}
              className="inline-flex h-9 w-9 items-center justify-center text-espresso transition-colors duration-200 hover:text-raspberry-deep"
            >
              <SearchIcon />
            </button>
            <button
              type="button"
              onClick={() =>
                showPlaceholderNotice(
                  "Member accounts launch in an upcoming phase.",
                )
              }
              aria-label="Account"
              className="inline-flex h-9 w-9 items-center justify-center text-espresso transition-colors duration-200 hover:text-raspberry-deep"
            >
              <AccountIcon />
            </button>
            <button
              type="button"
              onClick={() =>
                showPlaceholderNotice(
                  "Saved wishlist opens with the catalogue phase.",
                )
              }
              aria-label="Wishlist"
              className="inline-flex h-9 w-9 items-center justify-center text-espresso transition-colors duration-200 hover:text-raspberry-deep"
            >
              <WishlistIcon />
            </button>
            <Link
              href="/cart"
              aria-label={bagAriaLabel}
              onClick={() => {
                setActiveNotice(null);
                setIsSearchOpen(false);
              }}
              className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-eggplant ${
                pathname === "/cart"
                  ? "bg-raspberry text-white hover:bg-eggplant hover:text-butter"
                  : "bg-eggplant text-cream hover:bg-raspberry hover:text-white"
              }`}
            >
              <BagIcon />
              <span className="text-[11px] font-semibold tabular-nums">
                {displayedBagCount}
              </span>
            </Link>
          </div>

          {/* Mobile Right Utilities */}
          <div className="-mr-2 flex items-center gap-0.5 lg:hidden">
            <button
              ref={mobileSearchTriggerRef}
              type="button"
              onClick={toggleSearch}
              aria-label="Search"
              aria-expanded={isSearchOpen}
              aria-controls={searchPanelId}
              className="inline-flex h-11 w-11 items-center justify-center text-eggplant transition-colors duration-200 hover:text-raspberry-deep"
            >
              <SearchIcon />
            </button>
            <Link
              href="/cart"
              aria-label={bagAriaLabel}
              onClick={() => {
                setActiveNotice(null);
                setIsSearchOpen(false);
                setIsMenuOpen(false);
              }}
              className={`inline-flex h-11 items-center gap-1 rounded-full px-2.5 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-eggplant ${
                pathname === "/cart"
                  ? "text-raspberry-deep"
                  : "text-eggplant hover:text-raspberry-deep"
              }`}
            >
              <BagIcon />
              <span className="text-[11px] font-semibold tabular-nums">
                {displayedBagCount}
              </span>
            </Link>
          </div>
        </div>

        {/* Expandable Search Entry Bar */}
        {isSearchOpen && (
          <div
            id={searchPanelId}
            className="border-t border-border-subtle bg-cream"
          >
            <form
              onSubmit={handleSearchSubmit}
              className="mx-auto flex w-full max-w-content flex-col gap-3 px-5 py-4 md:px-10 lg:flex-row lg:items-center lg:justify-between lg:px-12 xl:px-16"
            >
              <div className="flex flex-1 items-center gap-3 border-b border-eggplant/40 pb-2">
                <span className="text-raspberry-deep">
                  <SearchIcon />
                </span>
                <label htmlFor={searchInputId} className="sr-only">
                  Search StyleLab
                </label>
                <input
                  ref={searchInputRef}
                  id={searchInputId}
                  type="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Search silhouettes, designers, edits..."
                  className="w-full bg-transparent text-[14px] text-espresso placeholder:text-ink-muted focus-visible:outline-none"
                />
                <button
                  type="submit"
                  className="whitespace-nowrap rounded-full bg-raspberry px-5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-white transition-colors duration-200 hover:bg-eggplant hover:text-butter"
                >
                  Search
                </button>
              </div>
              <div className="flex items-center justify-between gap-4 lg:justify-end">
                <p className="text-[11px] tracking-[0.02em] text-ink-muted">
                  Preview entry — full catalogue search arrives next.
                </p>
                <button
                  type="button"
                  onClick={() => setIsSearchOpen(false)}
                  aria-label="Close search"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center text-espresso transition-colors duration-200 hover:text-raspberry-deep"
                >
                  <CloseIcon />
                </button>
              </div>
            </form>
          </div>
        )}

        {/* High-Contrast Status Strip for Unimplemented Destinations */}
        {activeNotice && (
          <div
            role="status"
            aria-live="polite"
            className="bg-eggplant text-cream"
          >
            <div className="mx-auto flex w-full max-w-content items-center justify-between gap-4 px-5 py-2.5 md:px-10 lg:px-12 xl:px-16">
              <p className="text-[12px] font-medium tracking-[0.01em] text-cream">
                {activeNotice}
              </p>
              <button
                type="button"
                onClick={() => setActiveNotice(null)}
                aria-label="Dismiss notice"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center text-butter transition-colors duration-200 hover:text-cream focus-visible:outline-butter"
              >
                <CloseIcon />
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Mobile Navigation Drawer */}
      {isMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-labelledby={drawerTitleId}
          id={drawerId}
        >
          <div
            className="fixed inset-0 bg-overlay transition-opacity duration-200"
            onClick={closeMenu}
            aria-hidden="true"
          />

          <div
            ref={drawerPanelRef}
            className="fixed inset-y-0 left-0 flex w-full max-w-[360px] flex-col bg-eggplant text-cream"
          >
            <div className="flex h-[56px] items-center justify-between border-b border-border-eggplant px-5">
              <h2 id={drawerTitleId} className="sr-only">
                Navigation Menu
              </h2>
              <span className="font-poster text-[15px] uppercase tracking-[-0.03em] text-butter">
                Style<span className="text-rose">Lab</span>
              </span>
              <button
                ref={drawerCloseRef}
                type="button"
                onClick={closeMenu}
                aria-label="Close navigation menu"
                className="-mr-2.5 inline-flex h-11 w-11 items-center justify-center text-cream transition-colors duration-200 hover:text-butter focus-visible:outline-butter"
              >
                <CloseIcon />
              </button>
            </div>

            <nav
              aria-label="Mobile navigation"
              className="flex flex-1 flex-col overflow-y-auto px-5 py-6"
            >
              <ul className="divide-y divide-border-eggplant border-y border-border-eggplant">
                {PRIMARY_NAV_ITEMS.map((item, idx) => {
                  const isActive = item.href
                    ? pathname === item.href ||
                      pathname.startsWith(`${item.href}/`)
                    : false;

                  return (
                    <li key={item.id}>
                      {item.href ? (
                        <Link
                          href={item.href}
                          aria-current={isActive ? "page" : undefined}
                          onClick={() => {
                            setIsMenuOpen(false);
                            setActiveNotice(null);
                            setIsSearchOpen(false);
                          }}
                          className={`flex w-full items-center justify-between py-4 text-left font-poster text-[26px] uppercase leading-tight tracking-[-0.025em] transition-colors duration-200 hover:text-butter focus-visible:outline-butter ${
                            isActive ? "text-butter" : "text-cream"
                          }`}
                        >
                          <span className="inline-flex items-baseline gap-3">
                            <span className="font-sans text-[10px] font-semibold tracking-[0.14em] text-rose tabular-nums">
                              0{idx + 1}
                            </span>
                            <span>{item.label}</span>
                          </span>
                          <span
                            aria-hidden="true"
                            className="font-sans text-[10px] font-semibold uppercase tracking-[0.14em] text-rose"
                          >
                            {isActive ? "Current" : "Explore"}
                          </span>
                        </Link>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            item.statusMessage &&
                            showPlaceholderNotice(item.statusMessage)
                          }
                          className="flex w-full items-center justify-between py-4 text-left font-poster text-[26px] uppercase leading-tight tracking-[-0.025em] text-cream transition-colors duration-200 hover:text-butter focus-visible:outline-butter"
                        >
                          <span className="inline-flex items-baseline gap-3">
                            <span className="font-sans text-[10px] font-semibold tracking-[0.14em] text-rose tabular-nums">
                              0{idx + 1}
                            </span>
                            <span>{item.label}</span>
                          </span>
                          <span
                            aria-hidden="true"
                            className="font-sans text-[10px] font-semibold uppercase tracking-[0.14em] text-butter"
                          >
                            Soon
                          </span>
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>

              <div className="mt-auto grid grid-cols-2 gap-3 pt-8">
                <button
                  type="button"
                  onClick={() =>
                    showPlaceholderNotice(
                      "Member accounts launch in an upcoming phase.",
                    )
                  }
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-border-eggplant-strong px-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-cream transition-colors duration-200 hover:border-butter hover:bg-butter hover:text-eggplant focus-visible:outline-butter"
                >
                  <AccountIcon />
                  <span>Account</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    showPlaceholderNotice(
                      "Saved wishlist opens with the catalogue phase.",
                    )
                  }
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-border-eggplant-strong px-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-cream transition-colors duration-200 hover:border-butter hover:bg-butter hover:text-eggplant focus-visible:outline-butter"
                >
                  <WishlistIcon />
                  <span>Wishlist</span>
                </button>
              </div>

              <p className="mt-6 text-[10px] font-semibold uppercase tracking-[0.18em] text-rose">
                Myntra StyleLab — Issue 01
              </p>
            </nav>
          </div>
        </div>
      )}
    </>
  );
}
