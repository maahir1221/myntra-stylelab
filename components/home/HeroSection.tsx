import Image from "next/image";
import { HERO_MEDIA } from "@/lib/constants/assets";
import { HeroActions } from "./HeroActions";

export function HeroSection() {
  const hero = HERO_MEDIA.primary;

  return (
    <section
      aria-labelledby="hero-heading"
      className="surface-grainy-hero overflow-x-clip text-espresso"
    >
      <div className="relative z-10 mx-auto w-full max-w-content px-5 pb-10 pt-5 md:px-10 md:pb-12 md:pt-6 lg:px-12 lg:pb-14 lg:pt-6 xl:px-16">
        {/* Compact Editorial Campaign Masthead */}
        <div className="editorial-reveal flex items-center justify-between gap-4 border-b border-espresso/15 pb-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-eggplant md:text-[11px]">
          <span>Myntra StyleLab — Issue 01</span>
          <span className="hidden sm:inline text-espresso/75">
            Bold Editorial × Contemporary Streetwear
          </span>
          <span className="tabular-nums text-raspberry-deep">AW Campaign</span>
        </div>

        {/* MYRRO-Inspired Giant Edge-to-Edge Wordmark + Overlapping Fashion Portrait */}
        <div className="relative mt-5 grid grid-cols-1 gap-6 md:mt-6 lg:mt-8">
          {/* Layer 0: Giant Display Wordmark Spanning Viewport Width */}
          <div className="editorial-reveal editorial-reveal-delay-1 relative z-0 flex flex-col items-center text-center">
            <h1
              id="hero-heading"
              className="w-full select-none font-poster text-[clamp(3.3rem,18.2vw,16.5rem)] uppercase leading-[0.82] tracking-[-0.045em] text-eggplant"
            >
              <span>Style</span>
              <span className="text-raspberry">Lab</span>
            </h1>
          </div>

          {/* Layer 1: Dominant Vertical Portrait Interacting Directly with Giant Letters */}
          <div className="relative z-10 -mt-7 grid grid-cols-1 gap-7 md:-mt-16 md:grid-cols-12 md:items-end md:gap-8 lg:-mt-28 xl:-mt-36">
            {/* Left Editorial Campaign Statement */}
            <div className="editorial-reveal editorial-reveal-delay-2 order-2 md:order-1 md:col-span-4 md:pb-4 lg:col-span-4">
              <p className="font-display text-[clamp(1.75rem,3vw,2.65rem)] font-normal italic leading-[1.05] tracking-[-0.02em] text-eggplant">
                Find your own kind of beautiful.
              </p>
              <p className="mt-3 max-w-[34ch] text-[14px] leading-[1.6] text-ink-muted md:text-[15px]">
                A contemporary fashion campaign built for bold silhouettes,
                confident fit, and effortless outfit styling.
              </p>
              <HeroActions />
            </div>

            {/* Center Campaign Portrait — overlaps boldly in front of giant letters */}
            <figure className="editorial-media-reveal group order-1 md:order-2 md:col-span-5 md:col-start-5 lg:col-span-4 lg:col-start-5">
              <div className="relative aspect-[3/4] w-full overflow-hidden rounded-card border border-eggplant/15 bg-rose/30 shadow-[0_24px_60px_-24px_rgba(61,28,79,0.34)]">
                <Image
                  src={hero.src}
                  alt={hero.alt}
                  fill
                  preload
                  fetchPriority="high"
                  sizes="(max-width: 767px) calc(100vw - 40px), (max-width: 1023px) 42vw, 34vw"
                  className="object-cover object-[center_10%] transition-transform duration-700 ease-out group-hover:scale-[1.025]"
                />
              </div>
              <figcaption className="mt-2.5 flex items-center justify-between gap-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-eggplant">
                <span className="tabular-nums">{hero.lookCode}</span>
                <span className="text-right text-ink-muted">
                  {hero.caption}
                </span>
              </figcaption>
            </figure>

            {/* Right Quiet Campaign Metadata */}
            <div className="order-3 hidden border-t border-espresso/15 pt-4 md:col-span-3 md:col-start-10 md:block md:self-end md:pb-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-raspberry-deep">
                Featured Edit
              </p>
              <p className="mt-2 text-[13px] font-medium leading-[1.55] text-espresso">
                Crimson beaded tailoring, bold colour blocking, and fit-first
                discovery.
              </p>
              <p className="mt-4 text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-muted tabular-nums">
                01 / Butter × Raspberry
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
