/**
 * Centralised media asset registry for Myntra StyleLab.
 *
 * Replace temporary campaign, category, and mock preview product imagery here
 * so components remain decoupled from specific file paths or remote URLs.
 */

export interface EditorialImageAsset {
  readonly id: string;
  readonly src: string;
  readonly alt: string;
  readonly width: number;
  readonly height: number;
  readonly lookCode: string;
  readonly caption: string;
  readonly source: {
    readonly provider: string;
    readonly url: string;
    readonly note: string;
  };
}

export type CategoryId =
  | "women"
  | "men"
  | "accessories"
  | "footwear"
  | "beauty"
  | "ethnic-wear";

export interface CategoryAsset {
  readonly id: CategoryId;
  readonly slug: string;
  readonly index: string;
  readonly name: string;
  readonly tagline: string;
  readonly src: string;
  readonly alt: string;
  readonly width: number;
  readonly height: number;
  readonly objectPositionClass: string;
  readonly editorialLabel: string;
  readonly statusMessage: string;
  readonly source: {
    readonly provider: string;
    readonly url: string;
    readonly note: string;
  };
}

export interface MockProductAsset {
  readonly id: string;
  readonly brand: string;
  readonly name: string;
  readonly category: string;
  readonly priceInr: number;
  readonly sizes: readonly string[];
  readonly src: string;
  readonly alt: string;
  readonly width: number;
  readonly height: number;
  readonly objectPositionClass: string;
  readonly isMockPreview: true;
  readonly source: {
    readonly provider: string;
    readonly url: string;
  };
}

export const HERO_MEDIA = {
  primary: {
    id: "hero-editorial-primary",
    src: "/images/hero/stylelab-hero-editorial.jpg",
    alt: "Two fashion models standing against warm coastal dunes wearing deep crimson beaded and pleated evening couture",
    width: 1200,
    height: 1800,
    lookCode: "Look 01",
    caption: "Evening Couture — StyleLab Campaign",
    source: {
      provider: "Unsplash CDN (stored locally)",
      url: "https://images.unsplash.com/photo-1550614000-4895a10e1bfd",
      note: "Temporary campaign photography under Unsplash License.",
    },
  } satisfies EditorialImageAsset,
} as const;

export const CAMPAIGN_MEDIA = {
  primary: {
    id: "campaign-milan-coat",
    src: "/images/campaign/editorial-campaign.jpg",
    alt: "Fashion model in a tailored sky-blue wool overcoat posing dramatically in front of classic gothic cathedral architecture",
    width: 1200,
    height: 1800,
    lookCode: "Campaign 02",
    caption: "Street Couture — Movement in Form",
    source: {
      provider: "Unsplash CDN (stored locally)",
      url: "https://images.unsplash.com/photo-1539109136881-3be0616acf4b",
      note: "Temporary editorial campaign photography under Unsplash License.",
    },
  } satisfies EditorialImageAsset,
} as const;

export const CATEGORY_MEDIA: readonly CategoryAsset[] = [
  {
    id: "women",
    slug: "women",
    index: "01",
    name: "Women",
    tagline: "Discover women's fashion.",
    src: "/images/categories/women-editorial.jpg",
    alt: "Fashion model in a sculpted sheer ruffled gown posing outdoors against warm golden hills",
    width: 1200,
    height: 1804,
    objectPositionClass: "object-[center_14%]",
    editorialLabel: "Contemporary Silhouettes",
    statusMessage:
      "The Women catalogue launches in an upcoming phase of Myntra StyleLab.",
    source: {
      provider: "Unsplash CDN (stored locally)",
      url: "https://images.unsplash.com/photo-1581044777550-4cfa60707c03",
      note: "Temporary editorial photography under Unsplash License.",
    },
  },
  {
    id: "men",
    slug: "men",
    index: "02",
    name: "Men",
    tagline: "Redefine everyday style.",
    src: "/images/categories/men-editorial.jpg",
    alt: "Model wearing a tailored contemporary suit with a crisp white shirt and pocket square accent",
    width: 1200,
    height: 1800,
    objectPositionClass: "object-[center_10%]",
    editorialLabel: "Modern Tailoring",
    statusMessage:
      "The Men catalogue launches in an upcoming phase of Myntra StyleLab.",
    source: {
      provider: "Unsplash CDN (stored locally)",
      url: "https://images.unsplash.com/photo-1617137984095-74e4e5e3613f",
      note: "Temporary editorial photography under Unsplash License.",
    },
  },
  {
    id: "accessories",
    slug: "accessories",
    index: "03",
    name: "Accessories",
    tagline: "The finishing touches.",
    src: "/images/categories/accessories-editorial.jpg",
    alt: "Close editorial portrait of a woman in warm golden light adjusting round metal-frame sunglasses",
    width: 1200,
    height: 801,
    objectPositionClass: "object-center",
    editorialLabel: "Objects & Accents",
    statusMessage:
      "The Accessories edit launches in an upcoming phase of Myntra StyleLab.",
    source: {
      provider: "Unsplash CDN (stored locally)",
      url: "https://images.unsplash.com/photo-1577277625082-36df4915ebeb",
      note: "Temporary lifestyle eyewear editorial under Unsplash License.",
    },
  },
  {
    id: "footwear",
    slug: "footwear",
    index: "04",
    name: "Footwear",
    tagline: "Find your stride.",
    src: "/images/categories/footwear-editorial.jpg",
    alt: "Close editorial view of warm cognac leather lace-up boots styled with dark denim and a camel jacket",
    width: 1200,
    height: 1600,
    objectPositionClass: "object-bottom",
    editorialLabel: "Grounded Forms",
    statusMessage:
      "The Footwear catalogue launches in an upcoming phase of Myntra StyleLab.",
    source: {
      provider: "Unsplash CDN (stored locally)",
      url: "https://images.unsplash.com/photo-1638247025967-b4e38f787b76",
      note: "Temporary editorial photography under Unsplash License.",
    },
  },
  {
    id: "beauty",
    slug: "beauty",
    index: "05",
    name: "Beauty",
    tagline: "Beauty and beyond.",
    src: "/images/categories/beauty-editorial.jpg",
    alt: "Minimal cosmetics flat-lay on warm sand background with rose-gold brushes, warm bronzer, and coral lipstick",
    width: 1200,
    height: 1200,
    objectPositionClass: "object-center",
    editorialLabel: "Colour & Ritual",
    statusMessage:
      "The Beauty curation launches in an upcoming phase of Myntra StyleLab.",
    source: {
      provider: "Unsplash CDN (stored locally)",
      url: "https://images.unsplash.com/photo-1596462502278-27bfdc403348",
      note: "Temporary editorial photography under Unsplash License.",
    },
  },
  {
    id: "ethnic-wear",
    slug: "ethnic-wear",
    index: "06",
    name: "Ethnic Wear",
    tagline: "Tradition, reimagined.",
    src: "/images/categories/ethnic-editorial.jpg",
    alt: "Indian fashion model draped in a deep plum and antique gold Banarasi silk saree against a crimson backdrop",
    width: 1200,
    height: 1800,
    objectPositionClass: "object-[center_12%]",
    editorialLabel: "Heritage Reimagined",
    statusMessage:
      "The Ethnic Wear edit launches in an upcoming phase of Myntra StyleLab.",
    source: {
      provider: "Unsplash CDN (stored locally)",
      url: "https://images.unsplash.com/photo-1610030469983-98e550d6193c",
      note: "Temporary editorial photography under Unsplash License.",
    },
  },
] as const;

export const CATEGORY_BY_ID: Record<CategoryId, CategoryAsset> = {
  women: CATEGORY_MEDIA[0],
  men: CATEGORY_MEDIA[1],
  accessories: CATEGORY_MEDIA[2],
  footwear: CATEGORY_MEDIA[3],
  beauty: CATEGORY_MEDIA[4],
  "ethnic-wear": CATEGORY_MEDIA[5],
};

/**
 * Sample mock catalogue items strictly for UI preview layout.
 * Replace with live Supabase / API data when the catalogue phase ships.
 */
export const MOCK_PREVIEW_PRODUCTS: readonly MockProductAsset[] = [
  {
    id: "mock-bomber-01",
    brand: "StyleLab Edit (Sample)",
    name: "Terracotta Zip Bomber Jacket",
    category: "Outerwear",
    priceInr: 4290,
    sizes: ["XS", "S", "M", "L", "XL"],
    src: "/images/products/product-bomber.jpg",
    alt: "Terracotta zip-front minimalist bomber jacket held on a white hanger against a neutral studio wall",
    width: 1200,
    height: 1600,
    objectPositionClass: "object-center",
    isMockPreview: true,
    source: {
      provider: "Unsplash CDN (stored locally)",
      url: "https://images.unsplash.com/photo-1591047139829-d91aecb6caea",
    },
  },
  {
    id: "mock-dress-02",
    brand: "StyleLab Edit (Sample)",
    name: "Ivory Eyelet Off-Shoulder Dress",
    category: "Womenswear",
    priceInr: 3490,
    sizes: ["XS", "S", "M", "L"],
    src: "/images/products/product-dress.jpg",
    alt: "Model walking down sunlit stairs wearing a crisp ivory eyelet off-shoulder mini dress",
    width: 1200,
    height: 1798,
    objectPositionClass: "object-[center_12%]",
    isMockPreview: true,
    source: {
      provider: "Unsplash CDN (stored locally)",
      url: "https://images.unsplash.com/photo-1515372039744-b8f02a3ae446",
    },
  },
  {
    id: "mock-blazer-03",
    brand: "StyleLab Edit (Sample)",
    name: "Checked Wool Three-Piece Blazer",
    category: "Tailoring",
    priceInr: 6890,
    sizes: ["S", "M", "L", "XL"],
    src: "/images/products/product-blazer.jpg",
    alt: "Close editorial view of a tailored slate-blue checked wool blazer and waistcoat over a crisp shirt",
    width: 1200,
    height: 1200,
    objectPositionClass: "object-center",
    isMockPreview: true,
    source: {
      provider: "Unsplash CDN (stored locally)",
      url: "https://images.unsplash.com/photo-1594938298603-c8148c4dae35",
    },
  },
  {
    id: "mock-eyewear-04",
    brand: "StyleLab Edit (Sample)",
    name: "Brushed Gold Round Sunglasses",
    category: "Accessories",
    priceInr: 2190,
    sizes: ["One Size"],
    src: "/images/products/product-eyewear.jpg",
    alt: "Minimalist brushed gold round-frame sunglasses resting on a soft white marble surface",
    width: 1200,
    height: 1200,
    objectPositionClass: "object-center",
    isMockPreview: true,
    source: {
      provider: "Unsplash CDN (stored locally)",
      url: "https://images.unsplash.com/photo-1511499767150-a48a237f0083",
    },
  },
] as const;
