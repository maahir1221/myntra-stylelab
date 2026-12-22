const FIT_HIGHLIGHTS = [
  {
    index: "01",
    title: "Fit & Size",
    description:
      "Clear garment-cut notes — tailored, regular, or relaxed — before you pick a size.",
  },
  {
    index: "02",
    title: "Size Guide",
    description:
      "Structured brand measurement references planned for every product detail view.",
  },
  {
    index: "03",
    title: "Personalised Fit",
    description:
      "Smart Fit Advisor recommendations tailored to your saved preferences — coming soon.",
  },
  {
    index: "04",
    title: "Returns & Care",
    description:
      "Garment care notes and item-specific return eligibility shown per product at launch.",
  },
] as const;

export function FitConfidenceStrip() {
  return (
    <section
      aria-label="Fit and size confidence information"
      className="surface-grainy-butter w-full border-y border-espresso/15 text-espresso"
    >
      <div className="relative z-10 mx-auto w-full max-w-content px-5 py-9 md:px-10 md:py-11 lg:px-12 xl:px-16">
        <div className="grid grid-cols-1 divide-y divide-espresso/15 sm:grid-cols-2 sm:divide-y-0 sm:gap-x-8 sm:gap-y-7 lg:grid-cols-4 lg:gap-x-0 lg:divide-x lg:divide-espresso/15">
          {FIT_HIGHLIGHTS.map((item) => (
            <div
              key={item.index}
              className="py-4 first:pt-0 last:pb-0 sm:py-0 lg:px-7 lg:first:pl-0 lg:last:pr-0"
            >
              <div className="flex items-baseline gap-2.5">
                <span className="text-[10px] font-bold tracking-[0.16em] text-raspberry-deep tabular-nums">
                  {item.index}
                </span>
                <h2 className="text-[13px] font-extrabold uppercase tracking-[0.08em] text-eggplant">
                  {item.title}
                </h2>
              </div>
              <p className="mt-2 max-w-[30ch] text-[13px] leading-[1.55] text-ink-muted">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
