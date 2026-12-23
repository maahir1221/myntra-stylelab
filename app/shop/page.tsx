import { CatalogueClient } from "@/components/gemini/CatalogueClient";

export const metadata = {
  title: "Catalogue — Myntra StyleLab",
  description: "Browse curated fashion with smart filters for category, occasion, budget, and size availability.",
};

export default function ShopPage() {
  return <CatalogueClient />;
}
