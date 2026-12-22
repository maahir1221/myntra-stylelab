import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { ProductGallery } from "@/components/product/ProductGallery";
import { ProductPurchasePanel } from "@/components/product/ProductPurchasePanel";
import { RelatedProductsSection } from "@/components/product/RelatedProductsSection";
import {
  getCatalogueProducts,
  getProductBySlug,
  getRelatedProducts,
} from "@/lib/data/products";

export async function generateStaticParams() {
  const { items } = await getCatalogueProducts();
  return items.map((product) => ({ slug: product.slug }));
}

export async function generateMetadata(
  props: PageProps<"/products/[slug]">,
): Promise<Metadata> {
  const { slug } = await props.params;
  const product = await getProductBySlug(slug);

  if (!product) {
    return {
      title: "Product Not Found — Myntra StyleLab",
    };
  }

  return {
    title: `${product.name} — ${product.brand} | Myntra StyleLab`,
    description: product.description,
  };
}

export default async function ProductDetailPage(
  props: PageProps<"/products/[slug]">,
) {
  const { slug } = await props.params;
  const product = await getProductBySlug(slug);

  if (!product) {
    notFound();
  }

  const relatedProducts = await getRelatedProducts(product.id, 4);

  return (
    <div className="flex min-h-svh flex-col bg-canvas text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-5 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-eggplant focus:px-5 focus:py-2.5 focus:text-[11px] focus:font-semibold focus:uppercase focus:tracking-[0.14em] focus:text-butter focus-visible:outline-raspberry"
      >
        Skip to content
      </a>

      <SiteHeader />

      <main id="main-content" className="flex-1">
        {/* Quiet Editorial Breadcrumb */}
        <div className="mx-auto w-full max-w-content px-5 pt-5 md:px-10 md:pt-7 lg:px-12 xl:px-16">
          <nav aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-medium text-ink-muted">
              <li>
                <Link
                  href="/"
                  className="transition-colors hover:text-eggplant hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-eggplant"
                >
                  Home
                </Link>
              </li>
              <li aria-hidden="true" className="text-espresso/30">
                /
              </li>
              <li>
                <Link
                  href="/catalogue"
                  className="transition-colors hover:text-eggplant hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-eggplant"
                >
                  Shop
                </Link>
              </li>
              <li aria-hidden="true" className="text-espresso/30">
                /
              </li>
              <li>
                <Link
                  href={`/catalogue?category=${product.category}`}
                  className="transition-colors hover:text-eggplant hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-eggplant"
                >
                  {product.categoryLabel}
                </Link>
              </li>
              <li aria-hidden="true" className="hidden text-espresso/30 sm:inline">
                /
              </li>
              <li
                aria-current="page"
                className="hidden max-w-[34ch] truncate text-espresso sm:inline"
              >
                {product.name}
              </li>
            </ol>
          </nav>
        </div>

        {/* Two-Column Editorial PDP Layout */}
        <section className="mx-auto w-full max-w-content px-5 pb-16 pt-6 md:px-10 md:pb-20 md:pt-8 lg:px-12 lg:pb-24 xl:px-16">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start lg:gap-12 xl:gap-16">
            {/* Left: Dominant Product Photography */}
            <div className="lg:col-span-7">
              <ProductGallery
                productName={product.name}
                images={product.images}
                categoryLabel={product.categoryLabel}
              />
            </div>

            {/* Right: Sticky Editorial Purchase & Fit Column */}
            <div className="lg:sticky lg:top-[84px] lg:col-span-5">
              <ProductPurchasePanel product={product} />
            </div>
          </div>
        </section>

        {/* Related Products Rail */}
        <RelatedProductsSection products={relatedProducts} />
      </main>

      <footer className="surface-grainy-eggplant w-full text-cream">
        <div className="relative z-10 mx-auto flex w-full max-w-content flex-col gap-4 px-5 py-10 md:flex-row md:items-center md:justify-between md:px-10 lg:px-12 xl:px-16">
          <div className="flex items-baseline gap-3">
            <span className="font-poster text-[20px] uppercase tracking-[-0.03em] text-butter">
              Style<span className="text-rose">Lab</span>
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-rose">
              Myntra Editorial Preview
            </span>
          </div>
          <p className="text-[11px] text-cream/80">
            Sample mock product detail — no live inventory or checkout backend
            connected yet.
          </p>
        </div>
      </footer>
    </div>
  );
}
