import Link from "next/link";
import { Suspense } from "react";

async function SharedContent({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return (
    <div className="mx-auto max-w-2xl rounded-3xl border border-black/10 bg-white p-10 text-center">
      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-myntra">
        Shared Outfit Link
      </p>
      <h1 className="mt-2 font-serif text-3xl text-obsidian">
        Look Token: {token}
      </h1>
      <p className="mt-3 text-xs text-warmgray">
        Connect hosted Supabase to fetch live shared outfits from{" "}
        <code className="text-obsidian">GET /api/outfits/shared/{token}</code>.
      </p>
      <Link
        href="/studio"
        className="mt-6 inline-block rounded-full bg-obsidian px-6 py-2.5 text-xs font-semibold text-white hover:bg-myntra"
      >
        Open Outfit Builder
      </Link>
    </div>
  );
}

export default function SharedOutfitPage(props: PageProps<"/outfits/shared/[token]">) {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-3xl bg-white/70" />}>
      <SharedContent params={props.params} />
    </Suspense>
  );
}
