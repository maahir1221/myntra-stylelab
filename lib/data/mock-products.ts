import type { ProductSizeChart } from "@/types/fit";
import type { Product } from "@/types/product";

const ILLUSTRATIVE_SOURCE_LABEL =
  "Illustrative sample body-measurement chart — not official Myntra or brand sizing.";

const WOMEN_DRESS_SAMPLE_CHART: ProductSizeChart = {
  chartId: "illustrative-women-dresses-v1",
  measurementType: "body",
  unit: "cm",
  sourceLabel: ILLUSTRATIVE_SOURCE_LABEL,
  isVerified: false,
  applicableCategories: ["women", "ethnic-wear"],
  requiredMeasurements: ["chest", "waist", "hips"],
  rows: [
    { sizeLabel: "XS", chest: { min: 78, max: 83 }, waist: { min: 60, max: 65 }, hips: { min: 85, max: 90 } },
    { sizeLabel: "S", chest: { min: 82, max: 88 }, waist: { min: 64, max: 70 }, hips: { min: 89, max: 95 } },
    { sizeLabel: "M", chest: { min: 87, max: 94 }, waist: { min: 69, max: 76 }, hips: { min: 94, max: 101 } },
    { sizeLabel: "L", chest: { min: 93, max: 101 }, waist: { min: 75, max: 83 }, hips: { min: 100, max: 108 } },
    { sizeLabel: "XL", chest: { min: 100, max: 109 }, waist: { min: 82, max: 91 }, hips: { min: 107, max: 116 } },
  ],
};

const WOMEN_OUTERWEAR_SAMPLE_CHART: ProductSizeChart = {
  chartId: "illustrative-women-outerwear-v1",
  measurementType: "body",
  unit: "cm",
  sourceLabel: ILLUSTRATIVE_SOURCE_LABEL,
  isVerified: false,
  applicableCategories: ["women"],
  requiredMeasurements: ["chest", "waist"],
  optionalMeasurements: ["hips"],
  rows: [
    { sizeLabel: "XS", chest: { min: 78, max: 84 }, waist: { min: 60, max: 66 }, hips: { min: 85, max: 91 } },
    { sizeLabel: "S", chest: { min: 83, max: 90 }, waist: { min: 65, max: 72 }, hips: { min: 90, max: 97 } },
    { sizeLabel: "M", chest: { min: 89, max: 96 }, waist: { min: 71, max: 78 }, hips: { min: 96, max: 103 } },
    { sizeLabel: "L", chest: { min: 95, max: 104 }, waist: { min: 77, max: 86 }, hips: { min: 102, max: 111 } },
  ],
};

const MEN_OUTERWEAR_SAMPLE_CHART: ProductSizeChart = {
  chartId: "illustrative-men-outerwear-v1",
  measurementType: "body",
  unit: "cm",
  sourceLabel: ILLUSTRATIVE_SOURCE_LABEL,
  isVerified: false,
  applicableCategories: ["men"],
  requiredMeasurements: ["chest", "waist"],
  rows: [
    { sizeLabel: "S", chest: { min: 89, max: 95 }, waist: { min: 74, max: 80 } },
    { sizeLabel: "M", chest: { min: 94, max: 101 }, waist: { min: 79, max: 86 } },
    { sizeLabel: "L", chest: { min: 100, max: 108 }, waist: { min: 85, max: 93 } },
    { sizeLabel: "XL", chest: { min: 107, max: 116 }, waist: { min: 92, max: 101 } },
  ],
};

const MEN_SUIT_SAMPLE_CHART: ProductSizeChart = {
  chartId: "illustrative-men-tailoring-v1",
  measurementType: "body",
  unit: "cm",
  sourceLabel: ILLUSTRATIVE_SOURCE_LABEL,
  isVerified: false,
  applicableCategories: ["men"],
  requiredMeasurements: ["chest", "waist", "hips"],
  optionalMeasurements: ["inseam"],
  rows: [
    { sizeLabel: "S", chest: { min: 89, max: 95 }, waist: { min: 74, max: 80 }, hips: { min: 90, max: 96 }, inseam: { min: 76, max: 81 } },
    { sizeLabel: "M", chest: { min: 94, max: 101 }, waist: { min: 79, max: 86 }, hips: { min: 95, max: 102 }, inseam: { min: 78, max: 83 } },
    { sizeLabel: "L", chest: { min: 100, max: 108 }, waist: { min: 85, max: 93 }, hips: { min: 101, max: 109 }, inseam: { min: 79, max: 84 } },
    { sizeLabel: "XL", chest: { min: 107, max: 116 }, waist: { min: 92, max: 101 }, hips: { min: 108, max: 117 }, inseam: { min: 80, max: 85 } },
  ],
};

/**
 * Representative sample catalogue dataset for Myntra StyleLab Phase 3.1.
 *
 * IMPORTANT:
 * - Every entry is mock demonstration data (`isMock: true`) — NOT live Myntra
 *   inventory, verified pricing, stock counts, or guaranteed return SLAs.
 * - All image paths point strictly to verified local assets under `public/images/`.
 * - Two entries (`sl-f-002` and `sl-b-002`) reuse verified local images as
 *   representative alternate mock items so Footwear and Beauty have meaningful
 *   filter/sort variation without inventing fake asset paths.
 */
export const MOCK_PRODUCTS: readonly Product[] = [
  /* ------------------------------------------------------------------------
     WOMEN (3)
     ------------------------------------------------------------------------ */
  {
    id: "sl-w-001",
    slug: "ivory-eyelet-off-shoulder-dress",
    brand: "Atelier Noor",
    name: "Ivory Eyelet Off-Shoulder Dress",
    description:
      "Breezy cotton-eyelet mini silhouette framed with a softly elasticated off-shoulder ruffle and tiered hem designed for sunlit daytime dressing.",
    category: "women",
    categoryLabel: "Women",
    gender: "women",
    priceInr: 3490,
    originalPriceInr: 4290,
    currency: "INR",
    images: [
      {
        id: "sl-w-001-img-1",
        src: "/images/products/product-dress.jpg",
        alt: "Model walking down sunlit stairs wearing a crisp ivory eyelet off-shoulder mini dress",
        width: 1200,
        height: 1798,
        role: "primary",
      },
    ],
    sizes: [
      { value: "XS", availability: "available" },
      { value: "S", availability: "available" },
      { value: "M", availability: "low-stock", stockLabel: "Limited sizes left (sample)" },
      { value: "L", availability: "available" },
      { value: "XL", availability: "unavailable" },
    ],
    colours: [
      { name: "Ivory", hex: "#FFF5E9", variantId: "sl-w-001-ivory" },
      { name: "Muted Rose", hex: "#E9A2B5", variantId: "sl-w-001-rose" },
    ],
    tags: ["eyelet", "mini dress", "cotton", "summer", "ruffle", "daywear"],
    occasions: ["resort", "everyday"],
    fitInfo: {
      cut: "a-line",
      fitBias: "true-to-size",
      fabric: "100% embroidered cotton voile with lightweight cotton lining",
      care: "Gentle cold machine wash; line dry in shade",
      sizeGuideRef: "women-dresses-standard-v1",
      fitNotes:
        "Fitted softly through the bodice with a flared skirt. Between sizes? Take your usual size for an airy drape.",
      returnPolicyNote:
        "Sample policy placeholder — final return eligibility will be confirmed per item at checkout.",
    },
    sizeChart: WOMEN_DRESS_SAMPLE_CHART,
    availability: "in-stock",
    popularity: 92,
    createdAt: "2026-11-18T10:00:00Z",
    isMock: true,
  },
  {
    id: "sl-w-002",
    slug: "sculpted-sheer-organza-evening-gown",
    brand: "Maison Kora",
    name: "Sculpted Sheer Organza Evening Gown",
    description:
      "Statement editorial dress crafted with layered polka-sheer organza sleeves and cloud-like shoulder volume for gallery evenings and celebrations.",
    category: "women",
    categoryLabel: "Women",
    gender: "women",
    priceInr: 11890,
    currency: "INR",
    images: [
      {
        id: "sl-w-002-img-1",
        src: "/images/categories/women-editorial.jpg",
        alt: "Fashion model in a sculpted sheer ruffled organza gown posing outdoors against golden hills",
        width: 1200,
        height: 1804,
        role: "primary",
      },
    ],
    sizes: [
      { value: "XS", availability: "low-stock", stockLabel: "Limited stock (sample)" },
      { value: "S", availability: "available" },
      { value: "M", availability: "available" },
      { value: "L", availability: "unavailable" },
    ],
    colours: [
      { name: "Muted Rose", hex: "#E9A2B5", variantId: "sl-w-002-rose" },
      { name: "Ivory", hex: "#FFF5E9", variantId: "sl-w-002-ivory" },
    ],
    tags: ["organza", "gown", "statement", "editorial", "ruffle", "occasion"],
    occasions: ["evening", "festive"],
    fitInfo: {
      cut: "draped",
      fitBias: "runs-large",
      fabric: "Sheer silk-blend organza with tonal satin inner slip",
      care: "Specialist dry clean only",
      sizeGuideRef: "women-evening-v1",
      fitNotes:
        "Generous sleeve and torso volume. Size down for a closer neckline fit.",
      returnPolicyNote:
        "Sample policy placeholder — occasionwear eligibility shown per product once backend connects.",
    },
    sizeChart: {
      ...WOMEN_DRESS_SAMPLE_CHART,
      chartId: "illustrative-women-evening-v1",
      rows: WOMEN_DRESS_SAMPLE_CHART.rows.slice(0, 4),
    },
    availability: "low-stock",
    popularity: 88,
    createdAt: "2026-12-04T10:00:00Z",
    isMock: true,
  },
  {
    id: "sl-w-003",
    slug: "powder-blue-wool-overcoat",
    brand: "Vespera Studio",
    name: "Powder Blue Wool Overcoat",
    description:
      "Architectural longline overcoat cut from brushed wool blend with wide notch lapels, fluid drape, and effortless layering space over knitwear.",
    category: "women",
    categoryLabel: "Women",
    gender: "women",
    priceInr: 8990,
    originalPriceInr: 10990,
    currency: "INR",
    images: [
      {
        id: "sl-w-003-img-1",
        src: "/images/campaign/editorial-campaign.jpg",
        alt: "Fashion model in a tailored sky-blue wool overcoat posing in front of gothic cathedral architecture",
        width: 1200,
        height: 1800,
        role: "primary",
      },
    ],
    sizes: [
      { value: "XS", availability: "available" },
      { value: "S", availability: "available" },
      { value: "M", availability: "available" },
      { value: "L", availability: "low-stock", stockLabel: "Low stock (sample)" },
    ],
    colours: [
      { name: "Slate Blue", hex: "#7FA8C9", variantId: "sl-w-003-blue" },
      { name: "Eggplant", hex: "#3D1C4F", variantId: "sl-w-003-eggplant" },
    ],
    tags: ["overcoat", "wool", "outerwear", "winter", "layering", "street couture"],
    occasions: ["streetwear", "workwear", "evening"],
    fitInfo: {
      cut: "oversized",
      fitBias: "runs-large",
      fabric: "Brushed wool-polyester twill with smooth viscose lining",
      care: "Dry clean recommended",
      sizeGuideRef: "women-outerwear-v1",
      fitNotes:
        "Intentionally roomy shoulders for wearing over chunky knits or blazers.",
      returnPolicyNote:
        "Sample policy placeholder — final return terms confirmed per product at launch.",
    },
    sizeChart: WOMEN_OUTERWEAR_SAMPLE_CHART,
    availability: "in-stock",
    popularity: 96,
    createdAt: "2026-12-10T10:00:00Z",
    isMock: true,
  },

  /* ------------------------------------------------------------------------
     MEN (3)
     ------------------------------------------------------------------------ */
  {
    id: "sl-m-001",
    slug: "terracotta-minimalist-zip-bomber",
    brand: "Kova Menswear",
    name: "Terracotta Minimalist Zip Bomber",
    description:
      "Clean collarless bomber jacket finished in matte water-repellent twill with tonal rib trims and brushed metal zip closure.",
    category: "men",
    categoryLabel: "Men",
    gender: "men",
    priceInr: 4290,
    currency: "INR",
    images: [
      {
        id: "sl-m-001-img-1",
        src: "/images/products/product-bomber.jpg",
        alt: "Terracotta zip-front minimalist bomber jacket held on a white hanger against a neutral wall",
        width: 1200,
        height: 1600,
        role: "primary",
      },
    ],
    sizes: [
      { value: "S", availability: "available" },
      { value: "M", availability: "available" },
      { value: "L", availability: "available" },
      { value: "XL", availability: "low-stock", stockLabel: "Limited sizes (sample)" },
    ],
    colours: [
      { name: "Terracotta", hex: "#B8735B", variantId: "sl-m-001-terracotta" },
      { name: "Espresso", hex: "#282027", variantId: "sl-m-001-espresso" },
    ],
    tags: ["bomber", "jacket", "outerwear", "minimal", "streetwear", "layering"],
    occasions: ["streetwear", "everyday"],
    fitInfo: {
      cut: "relaxed",
      fitBias: "true-to-size",
      fabric: "Matte nylon-cotton twill shell with breathable mesh lining",
      care: "Gentle cold wash separately; do not tumble dry",
      sizeGuideRef: "men-outerwear-v1",
      fitNotes:
        "Sits neatly at the hip with relaxed chest ease for comfortable tee or hoodie layering.",
      returnPolicyNote:
        "Sample policy placeholder — item-specific return eligibility will appear at checkout.",
    },
    sizeChart: MEN_OUTERWEAR_SAMPLE_CHART,
    availability: "in-stock",
    popularity: 91,
    createdAt: "2026-12-08T10:00:00Z",
    isMock: true,
  },
  {
    id: "sl-m-002",
    slug: "checked-wool-three-piece-blazer",
    brand: "Rohan & Co. Tailors",
    name: "Checked Wool Three-Piece Blazer",
    description:
      "Refined windowpane-checked tailoring featuring structured shoulders, fine horn buttons, and crisp notch lapel geometry.",
    category: "men",
    categoryLabel: "Men",
    gender: "men",
    priceInr: 6890,
    originalPriceInr: 8490,
    currency: "INR",
    images: [
      {
        id: "sl-m-002-img-1",
        src: "/images/products/product-blazer.jpg",
        alt: "Tailored slate-blue checked wool blazer and waistcoat layered over a white dress shirt",
        width: 1200,
        height: 1200,
        role: "primary",
      },
    ],
    sizes: [
      { value: "S", availability: "unavailable" },
      { value: "M", availability: "available" },
      { value: "L", availability: "available" },
      { value: "XL", availability: "available" },
    ],
    colours: [
      { name: "Slate Blue", hex: "#4D6682", variantId: "sl-m-002-slate" },
    ],
    tags: ["blazer", "wool", "tailoring", "checked", "formal", "suit"],
    occasions: ["workwear", "evening", "wedding"],
    fitInfo: {
      cut: "tailored",
      fitBias: "runs-small",
      fabric: "Italian-inspired wool blend with soft satin half-lining",
      care: "Dry clean only; steam lightly on reverse",
      sizeGuideRef: "men-tailoring-v1",
      fitNotes:
        "Close through chest and waist. Size up if layering over thicker knitwear.",
      returnPolicyNote:
        "Sample policy placeholder — return and alteration notes confirmed per product at launch.",
    },
    sizeChart: {
      ...MEN_OUTERWEAR_SAMPLE_CHART,
      chartId: "illustrative-men-blazer-v1",
    },
    availability: "in-stock",
    popularity: 83,
    createdAt: "2026-10-22T10:00:00Z",
    isMock: true,
  },
  {
    id: "sl-m-003",
    slug: "slate-structured-contemporary-suit",
    brand: "Rohan & Co. Tailors",
    name: "Slate Structured Contemporary Suit",
    description:
      "Sleek modern two-piece suit with clean lapel stitching, subtle raspberry pocket-square accent, and tapered trouser proportions.",
    category: "men",
    categoryLabel: "Men",
    gender: "men",
    priceInr: 12490,
    currency: "INR",
    images: [
      {
        id: "sl-m-003-img-1",
        src: "/images/categories/men-editorial.jpg",
        alt: "Model wearing a tailored slate-navy contemporary suit with a crisp white shirt and pocket square",
        width: 1200,
        height: 1800,
        role: "primary",
      },
    ],
    sizes: [
      { value: "S", availability: "available" },
      { value: "M", availability: "low-stock", stockLabel: "Low stock (sample)" },
      { value: "L", availability: "available" },
      { value: "XL", availability: "available" },
    ],
    colours: [
      { name: "Slate Blue", hex: "#2A395C", variantId: "sl-m-003-navy" },
      { name: "Espresso", hex: "#282027", variantId: "sl-m-003-espresso" },
    ],
    tags: ["suit", "formal", "tailoring", "contemporary", "evening"],
    occasions: ["evening", "wedding", "workwear"],
    fitInfo: {
      cut: "structured",
      fitBias: "true-to-size",
      fabric: "Breathable worsted wool-blend suiting",
      care: "Dry clean only; hang on wide wooden hanger",
      sizeGuideRef: "men-tailoring-v1",
      fitNotes:
        "Sharp shoulder definition with balanced room through the upper arm.",
      returnPolicyNote:
        "Sample policy placeholder — final return terms confirmed per product at launch.",
    },
    sizeChart: MEN_SUIT_SAMPLE_CHART,
    availability: "in-stock",
    popularity: 86,
    createdAt: "2026-11-29T10:00:00Z",
    isMock: true,
  },

  /* ------------------------------------------------------------------------
     ACCESSORIES (2)
     ------------------------------------------------------------------------ */
  {
    id: "sl-a-001",
    slug: "brushed-gold-round-sunglasses",
    brand: "Solstice Objects",
    name: "Brushed Gold Round Sunglasses",
    description:
      "Lightweight brushed-gold wire frames paired with deep slate-tinted lenses for clean everyday editorial balance.",
    category: "accessories",
    categoryLabel: "Accessories",
    gender: "unisex",
    priceInr: 2190,
    currency: "INR",
    images: [
      {
        id: "sl-a-001-img-1",
        src: "/images/products/product-eyewear.jpg",
        alt: "Minimalist brushed gold round-frame sunglasses resting on soft white marble",
        width: 1200,
        height: 1200,
        role: "primary",
      },
    ],
    sizes: [{ value: "One Size", availability: "available" }],
    colours: [
      { name: "Gold", hex: "#C8A464", variantId: "sl-a-001-gold" },
    ],
    tags: ["sunglasses", "eyewear", "gold", "minimal", "round frames"],
    occasions: ["everyday", "resort", "streetwear"],
    fitInfo: {
      cut: "standard",
      fitBias: "one-size",
      fabric: "Brushed stainless steel alloy with UV-protective tinted lenses",
      care: "Wipe with microfiber cloth; store in hard case",
      sizeGuideRef: "eyewear-standard-v1",
      fitNotes:
        "Adjustable nose pads suited to narrow and medium bridge widths.",
      returnPolicyNote:
        "Sample policy placeholder — accessory return policy shown per item at checkout.",
    },
    availability: "in-stock",
    popularity: 79,
    createdAt: "2026-11-05T10:00:00Z",
    isMock: true,
  },
  {
    id: "sl-a-002",
    slug: "editorial-wire-frame-sunnies",
    brand: "Solstice Objects",
    name: "Editorial Wire-Frame Sunnies",
    description:
      "Sun-washed round metal frames inspired by vintage festival styling, designed to pair easily with warm neutral and ethnic edits.",
    category: "accessories",
    categoryLabel: "Accessories",
    gender: "unisex",
    priceInr: 2490,
    originalPriceInr: 2990,
    currency: "INR",
    images: [
      {
        id: "sl-a-002-img-1",
        src: "/images/categories/accessories-editorial.jpg",
        alt: "Close editorial portrait of a woman in warm golden light adjusting round metal-frame sunglasses",
        width: 1200,
        height: 801,
        role: "primary",
      },
    ],
    sizes: [{ value: "One Size", availability: "low-stock", stockLabel: "Low stock (sample)" }],
    colours: [
      { name: "Gold", hex: "#C8A464", variantId: "sl-a-002-gold" },
      { name: "Espresso", hex: "#282027", variantId: "sl-a-002-espresso" },
    ],
    tags: ["sunglasses", "eyewear", "vintage", "gold", "editorial"],
    occasions: ["resort", "festive", "streetwear"],
    fitInfo: {
      cut: "standard",
      fitBias: "one-size",
      fabric: "Lightweight metal frame with gradient lenses",
      care: "Clean with lens-safe solution and dry cloth",
      sizeGuideRef: "eyewear-standard-v1",
      fitNotes:
        "Balanced round silhouette suited for oval, square, and heart face shapes.",
      returnPolicyNote:
        "Sample policy placeholder — return terms verified per product at launch.",
    },
    availability: "low-stock",
    popularity: 85,
    createdAt: "2026-12-01T10:00:00Z",
    isMock: true,
  },

  /* ------------------------------------------------------------------------
     FOOTWEAR (2 — sl-f-002 reuses local footwear photo as sample variant)
     ------------------------------------------------------------------------ */
  {
    id: "sl-f-001",
    slug: "cognac-lace-up-leather-boots",
    brand: "Stride Atelier",
    name: "Cognac Lace-Up Leather Boots",
    description:
      "Hand-finished ankle boots in warm cognac leather with subtle welt stitching and cushioned lugged soles for all-day city wear.",
    category: "footwear",
    categoryLabel: "Footwear",
    gender: "men",
    priceInr: 5790,
    currency: "INR",
    images: [
      {
        id: "sl-f-001-img-1",
        src: "/images/categories/footwear-editorial.jpg",
        alt: "Close editorial view of warm cognac leather lace-up boots styled with dark denim and camel jacket",
        width: 1200,
        height: 1600,
        role: "primary",
      },
    ],
    sizes: [
      { value: "UK 6", availability: "available" },
      { value: "UK 7", availability: "available" },
      { value: "UK 8", availability: "low-stock", stockLabel: "Limited sizes (sample)" },
      { value: "UK 9", availability: "available" },
      { value: "UK 10", availability: "unavailable" },
    ],
    colours: [
      { name: "Cognac", hex: "#9A623C", variantId: "sl-f-001-cognac" },
      { name: "Espresso", hex: "#282027", variantId: "sl-f-001-espresso" },
    ],
    tags: ["boots", "leather", "ankle boots", "lace-up", "footwear"],
    occasions: ["streetwear", "everyday", "workwear"],
    fitInfo: {
      cut: "regular",
      fitBias: "true-to-size",
      fabric: "Full-grain leather upper with rubber traction sole",
      care: "Wipe clean and condition leather periodically",
      sizeGuideRef: "footwear-uk-v1",
      fitNotes:
        "Standard width footbed. If wearing thick wool socks, consider sizing up half a size.",
      returnPolicyNote:
        "Sample policy placeholder — footwear exchange conditions confirmed per item at checkout.",
    },
    availability: "in-stock",
    popularity: 89,
    createdAt: "2026-11-12T10:00:00Z",
    isMock: true,
  },
  {
    id: "sl-f-002",
    slug: "espresso-derby-walking-boots",
    brand: "Stride Atelier",
    name: "Espresso Derby Walking Boots",
    description:
      "Representative sample colorway variant featuring a structured ankle shaft and weather-ready sole built for tailored and denim pairings.",
    category: "footwear",
    categoryLabel: "Footwear",
    gender: "unisex",
    priceInr: 6190,
    originalPriceInr: 7290,
    currency: "INR",
    images: [
      {
        id: "sl-f-002-img-1",
        // Representative mock image reuse — distinct photo pending backend catalogue imagery
        src: "/images/categories/footwear-editorial.jpg",
        alt: "Representative editorial image showing leather lace-up ankle boots styled on a city street",
        width: 1200,
        height: 1600,
        role: "lifestyle",
      },
    ],
    sizes: [
      { value: "UK 5", availability: "available" },
      { value: "UK 6", availability: "available" },
      { value: "UK 7", availability: "available" },
      { value: "UK 8", availability: "available" },
    ],
    colours: [
      { name: "Espresso", hex: "#282027", variantId: "sl-f-002-espresso" },
      { name: "Cognac", hex: "#9A623C", variantId: "sl-f-002-cognac" },
    ],
    tags: ["boots", "derby", "leather", "walking", "minimal", "mock-reuse"],
    occasions: ["everyday", "workwear"],
    fitInfo: {
      cut: "relaxed",
      fitBias: "runs-large",
      fabric: "Smooth leather upper with padded collar and stacked heel",
      care: "Buff with soft dry cloth; avoid prolonged soaking",
      sizeGuideRef: "footwear-uk-v1",
      fitNotes:
        "Slightly roomy toe box for day-long comfort. Between sizes? Consider sizing down.",
      returnPolicyNote:
        "Sample policy placeholder — mock item for filter and sort validation.",
    },
    availability: "in-stock",
    popularity: 74,
    createdAt: "2026-10-14T10:00:00Z",
    isMock: true,
  },

  /* ------------------------------------------------------------------------
     BEAUTY (2 — sl-b-002 reuses local beauty flat-lay as sample kit)
     ------------------------------------------------------------------------ */
  {
    id: "sl-b-001",
    slug: "warm-sand-satin-lip-cheek-edit",
    brand: "Rouge Lab",
    name: "Warm Sand Satin Lip & Cheek Edit",
    description:
      "Curated colour ritual pairing a luminous coral satin lipstick, warm terracotta bronzer, and rose-gold blending brush duo.",
    category: "beauty",
    categoryLabel: "Beauty",
    gender: "unisex",
    priceInr: 1890,
    currency: "INR",
    images: [
      {
        id: "sl-b-001-img-1",
        src: "/images/categories/beauty-editorial.jpg",
        alt: "Minimal cosmetics flat-lay on warm sand background with rose-gold brushes, warm bronzer, and coral lipstick",
        width: 1200,
        height: 1200,
        role: "primary",
      },
    ],
    sizes: [{ value: "Standard", availability: "available" }],
    colours: [
      { name: "Raspberry", hex: "#CF386D", variantId: "sl-b-001-raspberry" },
      { name: "Butter", hex: "#F7D3B0", variantId: "sl-b-001-butter" },
    ],
    tags: ["beauty", "lipstick", "bronzer", "brushes", "makeup", "gift set"],
    occasions: ["everyday", "evening", "festive"],
    fitInfo: {
      cut: "standard",
      fitBias: "one-size",
      fabric: "Dermatologist-tested vegan colour pigments (sample copy)",
      care: "Store cool and tightly capped away from direct sunlight",
      sizeGuideRef: "beauty-standard-v1",
      fitNotes:
        "Buildable pigment formulated for warm, neutral, and olive undertones.",
      returnPolicyNote:
        "Sample policy placeholder — hygiene-sealed beauty return rules shown per item at checkout.",
    },
    availability: "in-stock",
    popularity: 94,
    createdAt: "2026-12-12T10:00:00Z",
    isMock: true,
  },
  {
    id: "sl-b-002",
    slug: "rose-gold-editorial-brush-duo",
    brand: "Rouge Lab",
    name: "Rose-Gold Editorial Brush Duo",
    description:
      "Representative sample accessory kit featuring ultra-soft powder and eye blending brushes finished in muted rose-gold ferrules.",
    category: "beauty",
    categoryLabel: "Beauty",
    gender: "unisex",
    priceInr: 1290,
    originalPriceInr: 1590,
    currency: "INR",
    images: [
      {
        id: "sl-b-002-img-1",
        // Representative mock image reuse — distinct photo pending backend catalogue imagery
        src: "/images/categories/beauty-editorial.jpg",
        alt: "Representative beauty editorial flat-lay featuring rose-gold makeup brushes and warm neutral compacts",
        width: 1200,
        height: 1200,
        role: "lifestyle",
      },
    ],
    sizes: [{ value: "Standard", availability: "available" }],
    colours: [
      { name: "Muted Rose", hex: "#E9A2B5", variantId: "sl-b-002-rose" },
    ],
    tags: ["beauty", "brushes", "tools", "vegan", "mock-reuse"],
    occasions: ["everyday", "evening"],
    fitInfo: {
      cut: "standard",
      fitBias: "one-size",
      fabric: "Synthetic cruelty-free bristles with brushed aluminium handles",
      care: "Wash weekly with mild brush cleanser; air dry flat",
      sizeGuideRef: "beauty-standard-v1",
      fitNotes: "Ergonomic full-length handles suited to cream and powder textures.",
      returnPolicyNote:
        "Sample policy placeholder — mock item for catalogue filtering validation.",
    },
    availability: "in-stock",
    popularity: 77,
    createdAt: "2026-10-30T10:00:00Z",
    isMock: true,
  },

  /* ------------------------------------------------------------------------
     ETHNIC WEAR (2)
     ------------------------------------------------------------------------ */
  {
    id: "sl-e-001",
    slug: "eggplant-banarasi-silk-saree",
    brand: "Zari & Loom",
    name: "Eggplant Banarasi Silk Saree",
    description:
      "Rich deep-plum handwoven silk drape accented with antique gold zari border motifs and a complementary velvet blouse piece.",
    category: "ethnic-wear",
    categoryLabel: "Ethnic Wear",
    gender: "women",
    priceInr: 14990,
    originalPriceInr: 17990,
    currency: "INR",
    images: [
      {
        id: "sl-e-001-img-1",
        src: "/images/categories/ethnic-editorial.jpg",
        alt: "Indian fashion model draped in a deep plum and antique gold Banarasi silk saree",
        width: 1200,
        height: 1800,
        role: "primary",
      },
    ],
    sizes: [{ value: "Free Size", availability: "available" }],
    colours: [
      { name: "Eggplant", hex: "#3D1C4F", variantId: "sl-e-001-eggplant" },
      { name: "Gold", hex: "#C8A464", variantId: "sl-e-001-gold" },
    ],
    tags: ["saree", "banarasi", "silk", "zari", "ethnic", "wedding", "heritage"],
    occasions: ["wedding", "festive", "evening"],
    fitInfo: {
      cut: "draped",
      fitBias: "one-size",
      fabric: "Silk-blend Banarasi weave with metallic zari border (5.5m + unstitched blouse)",
      care: "Dry clean only; fold with muslin cloth",
      sizeGuideRef: "ethnic-saree-v1",
      fitNotes:
        "Standard 5.5-metre drape with 0.8-metre unstitched blouse fabric included.",
      returnPolicyNote:
        "Sample policy placeholder — festive/ethnic return rules confirmed per product at launch.",
    },
    availability: "in-stock",
    popularity: 95,
    createdAt: "2026-12-06T10:00:00Z",
    isMock: true,
  },
  {
    id: "sl-e-002",
    slug: "raspberry-beaded-pleated-couture-set",
    brand: "Zari & Loom",
    name: "Raspberry Beaded Pleated Couture Set",
    description:
      "Contemporary Indo-fusion two-piece pairing a hand-embellished off-shoulder bodice with fine sunburst-pleated crimson tiers.",
    category: "ethnic-wear",
    categoryLabel: "Ethnic Wear",
    gender: "women",
    priceInr: 18500,
    currency: "INR",
    images: [
      {
        id: "sl-e-002-img-1",
        src: "/images/hero/stylelab-hero-editorial.jpg",
        alt: "Two fashion models against coastal dunes wearing deep crimson and raspberry beaded evening couture sets",
        width: 1200,
        height: 1800,
        role: "primary",
      },
    ],
    sizes: [
      { value: "XS", availability: "low-stock", stockLabel: "Limited sizes (sample)" },
      { value: "S", availability: "available" },
      { value: "M", availability: "available" },
      { value: "L", availability: "low-stock", stockLabel: "Low stock (sample)" },
      { value: "XL", availability: "unavailable" },
    ],
    colours: [
      { name: "Raspberry", hex: "#CF386D", variantId: "sl-e-002-raspberry" },
    ],
    tags: ["couture", "indo-fusion", "beaded", "pleated", "festive", "statement"],
    occasions: ["wedding", "festive", "evening"],
    fitInfo: {
      cut: "tailored",
      fitBias: "true-to-size",
      fabric: "Hand-beaded georgette bodice with pleated chiffon skirt",
      care: "Dry clean only; store flat to protect beadwork",
      sizeGuideRef: "ethnic-couture-v1",
      fitNotes:
        "Structured waist band with hidden side zip. Check waist measurement closely for ideal fit.",
      returnPolicyNote:
        "Sample policy placeholder — couture exchange eligibility shown per product at checkout.",
    },
    sizeChart: {
      ...WOMEN_DRESS_SAMPLE_CHART,
      chartId: "illustrative-ethnic-couture-v1",
    },
    availability: "low-stock",
    popularity: 98,
    createdAt: "2026-12-15T10:00:00Z",
    isMock: true,
  },
] as const;
