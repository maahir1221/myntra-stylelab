import { OutfitStudioClient } from "@/components/gemini/OutfitStudioClient";

export const metadata = {
  title: "Outfit Builder Studio — Myntra StyleLab",
  description: "Mix and match garments on the ORZR hanging rail and free-move moodboard canvas.",
};

export default function StudioPage() {
  return <OutfitStudioClient />;
}
