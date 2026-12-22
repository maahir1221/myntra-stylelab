import type {
  AnchorHTMLAttributes,
  ButtonHTMLAttributes,
  ReactNode,
} from "react";

export type PillVariant =
  | "primary"
  | "secondary"
  | "primary-inverse"
  | "secondary-inverse"
  | "chip"
  | "chip-active";

const PILL_BASE =
  "group/pill inline-flex items-center justify-center gap-2 rounded-full font-sans font-semibold transition-colors duration-200 ease-out focus-visible:outline-2 focus-visible:outline-offset-2";

const PILL_VARIANT_CLASSES: Record<PillVariant, string> = {
  primary:
    "min-h-[46px] bg-raspberry px-7 py-3 text-[11px] uppercase tracking-[0.14em] text-white hover:bg-eggplant hover:text-butter focus-visible:outline-eggplant",
  secondary:
    "min-h-[46px] border border-eggplant/40 bg-transparent px-7 py-3 text-[11px] uppercase tracking-[0.14em] text-eggplant hover:border-eggplant hover:bg-eggplant hover:text-butter focus-visible:outline-eggplant",
  "primary-inverse":
    "min-h-[46px] bg-butter px-7 py-3 text-[11px] uppercase tracking-[0.14em] text-eggplant hover:bg-cream focus-visible:outline-butter",
  "secondary-inverse":
    "min-h-[46px] border border-border-eggplant-strong bg-transparent px-7 py-3 text-[11px] uppercase tracking-[0.14em] text-cream hover:border-raspberry hover:bg-raspberry hover:text-white focus-visible:outline-butter",
  chip:
    "min-h-[44px] border border-border-strong bg-surface px-4 py-2 text-[11px] uppercase tracking-[0.12em] text-espresso hover:border-eggplant hover:bg-eggplant hover:text-butter focus-visible:outline-eggplant lg:min-h-[38px] lg:py-1.5",
  "chip-active":
    "min-h-[44px] border border-raspberry bg-raspberry px-4 py-2 text-[11px] uppercase tracking-[0.12em] text-white hover:bg-eggplant hover:border-eggplant hover:text-butter focus-visible:outline-eggplant lg:min-h-[38px] lg:py-1.5",
};

export function getPillClasses(variant: PillVariant, extraClass = ""): string {
  return `${PILL_BASE} ${PILL_VARIANT_CLASSES[variant]}${extraClass ? ` ${extraClass}` : ""}`;
}

export function PillArrow({ className = "" }: { className?: string }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`shrink-0 transition-transform duration-200 ease-out group-hover/pill:translate-x-1${className ? ` ${className}` : ""}`}
    >
      <path d="M3 8h10" />
      <path d="M9 4l4 4-4 4" />
    </svg>
  );
}

interface PillButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: PillVariant;
  withArrow?: boolean;
  children: ReactNode;
}

export function PillButton({
  variant = "primary",
  withArrow = false,
  className = "",
  type = "button",
  children,
  ...rest
}: PillButtonProps) {
  return (
    <button
      type={type}
      className={getPillClasses(variant, className)}
      {...rest}
    >
      <span>{children}</span>
      {withArrow && <PillArrow />}
    </button>
  );
}

interface PillLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  variant?: PillVariant;
  withArrow?: boolean;
  children: ReactNode;
}

export function PillLink({
  variant = "secondary",
  withArrow = false,
  className = "",
  children,
  ...rest
}: PillLinkProps) {
  return (
    <a className={getPillClasses(variant, className)} {...rest}>
      <span>{children}</span>
      {withArrow && <PillArrow />}
    </a>
  );
}
