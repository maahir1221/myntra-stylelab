const inrCurrencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

/**
 * Formats a numeric INR amount using the Indian numbering system (e.g. `₹4,290`).
 * Returns `"—"` for non-finite inputs to avoid throwing inside UI render paths.
 */
export function formatInr(amount: number): string {
  if (!Number.isFinite(amount)) {
    return "—";
  }

  return inrCurrencyFormatter.format(amount);
}
