/**
 * Integer-paise monetary helpers for Myntra StyleLab.
 *
 * All database columns and API DTOs store INR prices as non-negative integer
 * paise (1 INR = 100 paise) to avoid IEEE-754 floating-point rounding bugs.
 *
 * Example:
 * - Database/API: `price_paise = 149900`
 * - Numeric INR:  `paiseToInr(149900)` -> `1499`
 * - Formatted UI: `formatPaise(149900)` -> `"₹1,499"`
 */

export const PAISE_PER_INR = 100 as const;

export type Paise = number;

export function assertValidPaise(value: number, allowNegative = false): Paise {
  if (!Number.isSafeInteger(value)) {
    throw new RangeError(`Expected integer paise value, received: ${String(value)}`);
  }
  if (!allowNegative && value < 0) {
    throw new RangeError(`Expected non-negative paise value, received: ${value}`);
  }
  return value;
}

/** Converts integer paise to numeric INR (e.g. `149950` -> `1499.5`). */
export function paiseToInr(paise: Paise): number {
  assertValidPaise(paise, true);
  return paise / PAISE_PER_INR;
}

/** Converts numeric INR to rounded integer paise (e.g. `1499.5` -> `149950`). */
export function inrToPaise(inr: number): Paise {
  if (!Number.isFinite(inr)) {
    throw new RangeError(`Expected finite INR value, received: ${String(inr)}`);
  }
  return Math.round(inr * PAISE_PER_INR);
}

const inrWholeFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const inrExactFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Formats integer paise for display in Indian Rupees.
 * Shows decimals only when paise remainder is non-zero (unless forced).
 */
export function formatPaise(paise: Paise, options?: { alwaysShowDecimals?: boolean }): string {
  assertValidPaise(paise, true);
  const inr = paise / PAISE_PER_INR;
  const hasRemainder = paise % PAISE_PER_INR !== 0;
  if (options?.alwaysShowDecimals || hasRemainder) {
    return inrExactFormatter.format(inr);
  }
  return inrWholeFormatter.format(inr);
}

/**
 * Computes discount percentage between MRP and sale price (both integer paise).
 * Returns an integer in `0..100`.
 */
export function calculateDiscountPct(mrpPaise: Paise, pricePaise: Paise): number {
  assertValidPaise(mrpPaise);
  assertValidPaise(pricePaise);
  if (mrpPaise === 0 || pricePaise >= mrpPaise) return 0;
  return Math.round(((mrpPaise - pricePaise) / mrpPaise) * 100);
}
