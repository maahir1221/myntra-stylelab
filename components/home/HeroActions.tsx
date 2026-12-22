"use client";

import { useLayoutEffect, useState } from "react";
import { PillButton } from "@/components/ui/PillButton";

export function HeroActions() {
  const [message, setMessage] = useState<string | null>(null);

  useLayoutEffect(() => {
    return () => setMessage(null);
  }, []);

  return (
    <div className="mt-5 md:mt-6">
      <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:gap-3.5">
        <PillButton
          variant="primary"
          withArrow
          onClick={() =>
            setMessage(
              "The curated collection launches in the next phase of StyleLab.",
            )
          }
          className="w-full sm:w-auto"
        >
          Shop Campaign
        </PillButton>

        <PillButton
          variant="secondary"
          onClick={() =>
            setMessage(
              "Smart Outfit Builder and Fit Advisor arrive in an upcoming phase.",
            )
          }
          className="w-full sm:w-auto"
        >
          Discover StyleLab
        </PillButton>
      </div>

      {message && (
        <p
          role="status"
          aria-live="polite"
          className="mt-3 max-w-[38ch] text-[12px] font-medium leading-relaxed text-eggplant"
        >
          {message}
        </p>
      )}
    </div>
  );
}
