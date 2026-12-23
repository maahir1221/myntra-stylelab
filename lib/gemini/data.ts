/**
 * Extracted from the supplied Gemini v2 frontend design.
 * Local image assets live in \`public/images/gemini/\` (no inline base64 bloat).
 * All prices are integer INR paise matching the backend contract.
 */
import type { FitType, Occasion, ProductCategory } from "@/types/domain";

export type GeminiSlot = "top" | "bottom" | "layer" | "footwear" | "accessory";

export interface GeminiProduct {
  id: string;
  name: string;
  brand: string;
  categoryLabel: string;
  backendCategory: ProductCategory;
  slot: GeminiSlot;
  occasion: Occasion;
  pricePaise: number;
  fitType: FitType;
  image: string;
  rackImage: string;
  stock: Record<string, number>;
}

export interface GeminiRunwayLook {
  id: string;
  code: string;
  word: string;
  moodLabel: string;
  stageBg: string;
  orbLeft: string;
  orbRight: string;
  pageBg: string;
  title: string;
  occasion: string;
  image: string;
  cutoutImage: string;
  description: string;
  items: Partial<Record<GeminiSlot, string>>;
}

export const GEMINI_PRODUCTS: GeminiProduct[] = [
  {
    "id": "p-cobalt-knit",
    "name": "Cobalt Ribbed Crew Knit",
    "brand": "Myntra Atelier",
    "categoryLabel": "Tops",
    "backendCategory": "top",
    "slot": "top",
    "occasion": "casual",
    "pricePaise": 329900,
    "fitType": "relaxed",
    "image": "/images/gemini/look-02-d40a38e5e8.jpg",
    "rackImage": "/images/gemini/look-02-d40a38e5e8.jpg",
    "stock": {
      "S": 6,
      "M": 11,
      "L": 8,
      "XL": 4
    }
  },
  {
    "id": "p-white-overshirt",
    "name": "Architectural Cotton Overshirt",
    "brand": "ORZR Studio",
    "categoryLabel": "Tops",
    "backendCategory": "top",
    "slot": "top",
    "occasion": "casual",
    "pricePaise": 389900,
    "fitType": "regular",
    "image": "/images/gemini/look-03-364a048117.jpg",
    "rackImage": "/images/gemini/look-03-364a048117.jpg",
    "stock": {
      "S": 9,
      "M": 14,
      "L": 10,
      "XL": 5
    }
  },
  {
    "id": "p-black-pleated-shirt",
    "name": "Matte Black Pleated Overshirt",
    "brand": "ORZR Studio",
    "categoryLabel": "Tops",
    "backendCategory": "top",
    "slot": "top",
    "occasion": "party",
    "pricePaise": 419900,
    "fitType": "relaxed",
    "image": "/images/gemini/look-04-6c3c556c90.jpg",
    "rackImage": "/images/gemini/look-04-6c3c556c90.jpg",
    "stock": {
      "S": 4,
      "M": 9,
      "L": 7,
      "XL": 3
    }
  },
  {
    "id": "p-charcoal-blazer",
    "name": "Structured Charcoal Wool Blazer",
    "brand": "Bruma Tailoring",
    "categoryLabel": "Layers",
    "backendCategory": "top",
    "slot": "layer",
    "occasion": "office",
    "pricePaise": 689900,
    "fitType": "slim",
    "image": "/images/gemini/look-05-d1b8c190cf.jpg",
    "rackImage": "/images/gemini/look-05-d1b8c190cf.jpg",
    "stock": {
      "S": 5,
      "M": 8,
      "L": 6,
      "XL": 2
    }
  },
  {
    "id": "p-ivory-nehru",
    "name": "Ivory Embroidered Silk Nehru Jacket",
    "brand": "Indya Loom",
    "categoryLabel": "Layers",
    "backendCategory": "top",
    "slot": "layer",
    "occasion": "ethnic",
    "pricePaise": 549900,
    "fitType": "regular",
    "image": "/images/gemini/look-06-9f74a49882.jpg",
    "rackImage": "/images/gemini/look-06-9f74a49882.jpg",
    "stock": {
      "S": 3,
      "M": 7,
      "L": 9,
      "XL": 5
    }
  },
  {
    "id": "p-leather-bomber",
    "name": "Cropped Matte Leather Bomber",
    "brand": "Noir District",
    "categoryLabel": "Layers",
    "backendCategory": "top",
    "slot": "layer",
    "occasion": "party",
    "pricePaise": 749900,
    "fitType": "slim",
    "image": "/images/gemini/look-07-ae03155cd2.jpg",
    "rackImage": "/images/gemini/look-07-ae03155cd2.jpg",
    "stock": {
      "S": 4,
      "M": 6,
      "L": 5,
      "XL": 2
    }
  },
  {
    "id": "p-puffer-emerald",
    "name": "Apex Technical Down Puffer (Emerald)",
    "brand": "BizzJump Lab",
    "categoryLabel": "Layers",
    "backendCategory": "top",
    "slot": "layer",
    "occasion": "casual",
    "pricePaise": 649900,
    "fitType": "relaxed",
    "image": "/images/gemini/look-01-91ea8634b9.jpg",
    "rackImage": "/images/gemini/look-01-91ea8634b9.jpg",
    "stock": {
      "S": 5,
      "M": 10,
      "L": 8,
      "XL": 4
    }
  },
  {
    "id": "p-puffer-sand",
    "name": "Apex Technical Down Puffer (Sand)",
    "brand": "BizzJump Lab",
    "categoryLabel": "Layers",
    "backendCategory": "top",
    "slot": "layer",
    "occasion": "casual",
    "pricePaise": 649900,
    "fitType": "relaxed",
    "image": "/images/gemini/look-08-a4e83fcbaf.jpg",
    "rackImage": "/images/gemini/look-08-a4e83fcbaf.jpg",
    "stock": {
      "S": 6,
      "M": 9,
      "L": 7,
      "XL": 3
    }
  },
  {
    "id": "p-ivory-trousers",
    "name": "Relaxed Ivory Pleated Trousers",
    "brand": "Bruma Tailoring",
    "categoryLabel": "Bottoms",
    "backendCategory": "bottom",
    "slot": "bottom",
    "occasion": "office",
    "pricePaise": 349900,
    "fitType": "relaxed",
    "image": "/images/gemini/look-09-8570fd525d.jpg",
    "rackImage": "/images/gemini/look-09-8570fd525d.jpg",
    "stock": {
      "S": 7,
      "M": 12,
      "L": 9,
      "XL": 4
    }
  },
  {
    "id": "p-charcoal-denim",
    "name": "Washed Slate Wide-Leg Denim",
    "brand": "Noir District",
    "categoryLabel": "Bottoms",
    "backendCategory": "bottom",
    "slot": "bottom",
    "occasion": "casual",
    "pricePaise": 299900,
    "fitType": "regular",
    "image": "/images/gemini/look-10-7c1515aca3.jpg",
    "rackImage": "/images/gemini/look-10-7c1515aca3.jpg",
    "stock": {
      "S": 8,
      "M": 15,
      "L": 11,
      "XL": 6
    }
  },
  {
    "id": "p-white-sneaker",
    "name": "Minimalist Court Leather Sneakers",
    "brand": "Myntra Atelier",
    "categoryLabel": "Footwear",
    "backendCategory": "footwear",
    "slot": "footwear",
    "occasion": "casual",
    "pricePaise": 429900,
    "fitType": "regular",
    "image": "/images/gemini/look-11-ea6d9db1d6.jpg",
    "rackImage": "/images/gemini/look-11-ea6d9db1d6.jpg",
    "stock": {
      "S": 6,
      "M": 10,
      "L": 9,
      "XL": 5
    }
  },
  {
    "id": "p-tan-loafer",
    "name": "Handcrafted Cognac Penny Loafers",
    "brand": "Indya Loom",
    "categoryLabel": "Footwear",
    "backendCategory": "footwear",
    "slot": "footwear",
    "occasion": "ethnic",
    "pricePaise": 489900,
    "fitType": "regular",
    "image": "/images/gemini/look-12-2df207c43b.jpg",
    "rackImage": "/images/gemini/look-12-2df207c43b.jpg",
    "stock": {
      "S": 4,
      "M": 8,
      "L": 6,
      "XL": 3
    }
  },
  {
    "id": "p-burgundy-oxford",
    "name": "Burgundy Oxford Cotton Shirt",
    "brand": "Aldeno",
    "categoryLabel": "Tops",
    "backendCategory": "top",
    "slot": "top",
    "occasion": "office",
    "pricePaise": 139300,
    "fitType": "regular",
    "image": "/images/gemini/look-13-aa67bb36ca.jpg",
    "rackImage": "/images/gemini/look-13-aa67bb36ca.jpg",
    "stock": {
      "S": 10,
      "M": 14,
      "L": 11,
      "XL": 6
    }
  },
  {
    "id": "p-navy-shirt",
    "name": "Midnight Navy Tailored Shirt",
    "brand": "Rare Rabbit",
    "categoryLabel": "Tops",
    "backendCategory": "top",
    "slot": "top",
    "occasion": "office",
    "pricePaise": 134900,
    "fitType": "slim",
    "image": "/images/gemini/look-14-d6c8fc6d14.jpg",
    "rackImage": "/images/gemini/look-14-d6c8fc6d14.jpg",
    "stock": {
      "S": 7,
      "M": 12,
      "L": 9,
      "XL": 5
    }
  },
  {
    "id": "p-olive-baggy-jeans",
    "name": "Olive Baggy Distressed Jeans",
    "brand": "Bewakoof",
    "categoryLabel": "Bottoms",
    "backendCategory": "bottom",
    "slot": "bottom",
    "occasion": "casual",
    "pricePaise": 149900,
    "fitType": "relaxed",
    "image": "/images/gemini/look-15-da18850396.jpg",
    "rackImage": "/images/gemini/look-15-da18850396.jpg",
    "stock": {
      "S": 8,
      "M": 13,
      "L": 10,
      "XL": 7
    }
  },
  {
    "id": "p-indigo-straight-jeans",
    "name": "Indigo Straight Mid-Rise Jeans",
    "brand": "Roadster",
    "categoryLabel": "Bottoms",
    "backendCategory": "bottom",
    "slot": "bottom",
    "occasion": "casual",
    "pricePaise": 139400,
    "fitType": "regular",
    "image": "/images/gemini/look-16-e5b74233bd.jpg",
    "rackImage": "/images/gemini/look-16-e5b74233bd.jpg",
    "stock": {
      "S": 9,
      "M": 15,
      "L": 12,
      "XL": 6
    }
  },
  {
    "id": "p-ivory-mojari",
    "name": "Ivory Embroidered Ethnic Mojaris",
    "brand": "House of Pataudi",
    "categoryLabel": "Footwear",
    "backendCategory": "footwear",
    "slot": "footwear",
    "occasion": "ethnic",
    "pricePaise": 150200,
    "fitType": "regular",
    "image": "/images/gemini/look-17-f15e46e704.jpg",
    "rackImage": "/images/gemini/look-17-f15e46e704.jpg",
    "stock": {
      "S": 5,
      "M": 11,
      "L": 8,
      "XL": 4
    }
  },
  {
    "id": "p-retro-green-sneaker",
    "name": "Forest & Cream Retro Sneakers",
    "brand": "Roadster",
    "categoryLabel": "Footwear",
    "backendCategory": "footwear",
    "slot": "footwear",
    "occasion": "casual",
    "pricePaise": 124900,
    "fitType": "regular",
    "image": "/images/gemini/look-18-be7834ff24.jpg",
    "rackImage": "/images/gemini/look-18-be7834ff24.jpg",
    "stock": {
      "S": 7,
      "M": 14,
      "L": 10,
      "XL": 5
    }
  },
  {
    "id": "p-women-camel-coat",
    "name": "Women Camel Tailored Overcoat",
    "brand": "StyleCast",
    "categoryLabel": "Layers",
    "backendCategory": "top",
    "slot": "layer",
    "occasion": "office",
    "pricePaise": 201500,
    "fitType": "regular",
    "image": "/images/gemini/look-19-3e1af0b331.jpg",
    "rackImage": "/images/gemini/look-19-3e1af0b331.jpg",
    "stock": {
      "S": 6,
      "M": 9,
      "L": 7,
      "XL": 3
    }
  },
  {
    "id": "p-women-ice-jacket",
    "name": "Women Ice-Blue Cropped Puffer",
    "brand": "Glitchez",
    "categoryLabel": "Layers",
    "backendCategory": "top",
    "slot": "layer",
    "occasion": "party",
    "pricePaise": 138500,
    "fitType": "relaxed",
    "image": "/images/gemini/look-20-79ef447622.jpg",
    "rackImage": "/images/gemini/look-20-79ef447622.jpg",
    "stock": {
      "S": 8,
      "M": 12,
      "L": 8,
      "XL": 4
    }
  },
  {
    "id": "p-women-rib-tee",
    "name": "Women Sage-Cream Ribbed Tee",
    "brand": "Myntra Atelier",
    "categoryLabel": "Tops",
    "backendCategory": "top",
    "slot": "top",
    "occasion": "casual",
    "pricePaise": 79900,
    "fitType": "slim",
    "image": "/images/gemini/look-21-7b14bc183a.jpg",
    "rackImage": "/images/gemini/look-21-7b14bc183a.jpg",
    "stock": {
      "S": 12,
      "M": 16,
      "L": 11,
      "XL": 6
    }
  },
  {
    "id": "p-women-wide-jeans",
    "name": "Women Vintage High-Rise Wide Jeans",
    "brand": "Glitchez",
    "categoryLabel": "Bottoms",
    "backendCategory": "bottom",
    "slot": "bottom",
    "occasion": "casual",
    "pricePaise": 169900,
    "fitType": "relaxed",
    "image": "/images/gemini/look-22-cb6dae6e16.jpg",
    "rackImage": "/images/gemini/look-22-cb6dae6e16.jpg",
    "stock": {
      "S": 9,
      "M": 14,
      "L": 10,
      "XL": 5
    }
  },
  {
    "id": "p-espresso-knit",
    "name": "Espresso Layered Cable-Knit Sweater",
    "brand": "Bruma Tailoring",
    "categoryLabel": "Tops",
    "backendCategory": "top",
    "slot": "top",
    "occasion": "office",
    "pricePaise": 279900,
    "fitType": "regular",
    "image": "/images/gemini/look-23-c4df6bb1f1.jpg",
    "rackImage": "/images/gemini/look-23-c4df6bb1f1.jpg",
    "stock": {
      "S": 6,
      "M": 11,
      "L": 9,
      "XL": 4
    }
  },
  {
    "id": "p-plaid-flannel",
    "name": "Midnight Tartan Plaid Flannel Shirt",
    "brand": "The Indian Garage Co",
    "categoryLabel": "Tops",
    "backendCategory": "top",
    "slot": "top",
    "occasion": "casual",
    "pricePaise": 119900,
    "fitType": "relaxed",
    "image": "/images/gemini/look-24-e57f2ed849.jpg",
    "rackImage": "/images/gemini/look-24-e57f2ed849.jpg",
    "stock": {
      "S": 8,
      "M": 15,
      "L": 12,
      "XL": 6
    }
  },
  {
    "id": "p-rose-linen",
    "name": "Dusty Rose Relaxed Linen Shirt",
    "brand": "Myntra Atelier",
    "categoryLabel": "Tops",
    "backendCategory": "top",
    "slot": "top",
    "occasion": "casual",
    "pricePaise": 189900,
    "fitType": "relaxed",
    "image": "/images/gemini/look-25-4bfb57d23d.jpg",
    "rackImage": "/images/gemini/look-25-4bfb57d23d.jpg",
    "stock": {
      "S": 7,
      "M": 13,
      "L": 10,
      "XL": 5
    }
  },
  {
    "id": "p-espresso-bag",
    "name": "Espresso Structured Leather Crossbody",
    "brand": "Myntra Atelier",
    "categoryLabel": "Accessories",
    "backendCategory": "accessory",
    "slot": "accessory",
    "occasion": "office",
    "pricePaise": 329900,
    "fitType": "regular",
    "image": "/images/gemini/look-26-84c6f6b0c7.jpg",
    "rackImage": "/images/gemini/look-26-84c6f6b0c7.jpg",
    "stock": {
      "S": 12,
      "M": 12,
      "L": 12,
      "XL": 12
    }
  },
  {
    "id": "p-tortoise-shades",
    "name": "Tortoiseshell Acetate Sunglasses",
    "brand": "ORZR Studio",
    "categoryLabel": "Accessories",
    "backendCategory": "accessory",
    "slot": "accessory",
    "occasion": "casual",
    "pricePaise": 189900,
    "fitType": "regular",
    "image": "/images/gemini/look-27-cc4b1410c7.jpg",
    "rackImage": "/images/gemini/look-27-cc4b1410c7.jpg",
    "stock": {
      "S": 15,
      "M": 15,
      "L": 15,
      "XL": 15
    }
  }
];

export const GEMINI_RUNWAY_LOOKS: GeminiRunwayLook[] = [
  {
    "id": "look-1",
    "code": "LOOK 01",
    "word": "cobalt",
    "moodLabel": "Cobalt Mist",
    "stageBg": "#CFD8F6",
    "orbLeft": "#E9EEFF",
    "orbRight": "#AFC1F5",
    "pageBg": "#EEF2FC",
    "title": "Cobalt Gallery Minimal",
    "occasion": "Casual",
    "image": "/images/gemini/look-02-d40a38e5e8.jpg",
    "cutoutImage": "/images/gemini/look-28-a7adc957d4.png",
    "description": "Relaxed royal cobalt knit paired with fluid ivory pleated trousers and crisp architectural court sneakers.",
    "items": {
      "top": "p-cobalt-knit",
      "bottom": "p-ivory-trousers",
      "footwear": "p-white-sneaker"
    }
  },
  {
    "id": "look-2",
    "code": "LOOK 02",
    "word": "tailored",
    "moodLabel": "Slate Silver",
    "stageBg": "#D8DAE0",
    "orbLeft": "#F0F1F4",
    "orbRight": "#BEC2CC",
    "pageBg": "#F1F2F5",
    "title": "Monochrome Tailored Office",
    "occasion": "Office",
    "image": "/images/gemini/look-05-d1b8c190cf.jpg",
    "cutoutImage": "/images/gemini/look-29-ad2186e457.png",
    "description": "Sharp charcoal wool blazer over minimalist layers, balanced with wide-leg slate trousers and leather footwear.",
    "items": {
      "top": "p-charcoal-blazer",
      "bottom": "p-charcoal-denim",
      "footwear": "p-tan-loafer"
    }
  },
  {
    "id": "look-3",
    "code": "LOOK 03",
    "word": "ochre",
    "moodLabel": "Warm Ochre",
    "stageBg": "#E7D8BD",
    "orbLeft": "#F8EFE0",
    "orbRight": "#D5BD93",
    "pageBg": "#F7F2E8",
    "title": "Contemporary Ivory Ethnic",
    "occasion": "Ethnic",
    "image": "/images/gemini/look-06-9f74a49882.jpg",
    "cutoutImage": "/images/gemini/look-30-f94cc10bf8.png",
    "description": "Tone-on-tone embroidered silk Nehru jacket styled with tapered ivory tailoring and cognac leather loafers.",
    "items": {
      "top": "p-ivory-nehru",
      "bottom": "p-ivory-trousers",
      "footwear": "p-tan-loafer"
    }
  },
  {
    "id": "look-4",
    "code": "LOOK 04",
    "word": "noir",
    "moodLabel": "Ash Graphite",
    "stageBg": "#C8CDD6",
    "orbLeft": "#E4E7EE",
    "orbRight": "#A8B0BE",
    "pageBg": "#ECEFF4",
    "title": "After-Hours Slate Streetwear",
    "occasion": "Party",
    "image": "/images/gemini/look-07-ae03155cd2.jpg",
    "cutoutImage": "/images/gemini/look-31-69ed91c940.png",
    "description": "Cropped matte leather bomber jacket contrasted against washed charcoal wide denim and sleek low-tops.",
    "items": {
      "top": "p-leather-bomber",
      "bottom": "p-charcoal-denim",
      "footwear": "p-white-sneaker"
    }
  },
  {
    "id": "look-5",
    "code": "LOOK 05",
    "word": "espresso",
    "moodLabel": "Warm Espresso",
    "stageBg": "#DFD2C3",
    "orbLeft": "#F5ECE2",
    "orbRight": "#C4AE97",
    "pageBg": "#F6F0E8",
    "title": "Espresso Cable-Knit Preppy",
    "occasion": "Office",
    "image": "/images/gemini/look-32-98e921081f.png",
    "cutoutImage": "/images/gemini/look-32-98e921081f.png",
    "description": "Rich espresso cable-knit layered over a crisp white collar with wide-leg tailored black trousers.",
    "items": {
      "top": "p-espresso-knit",
      "bottom": "p-charcoal-denim",
      "footwear": "p-tan-loafer"
    }
  },
  {
    "id": "look-6",
    "code": "LOOK 06",
    "word": "plaid",
    "moodLabel": "Sage Slate",
    "stageBg": "#CFE0D5",
    "orbLeft": "#EBF5EE",
    "orbRight": "#AEC8B8",
    "pageBg": "#EFF5F1",
    "title": "Midnight Plaid Streetwear",
    "occasion": "Casual",
    "image": "/images/gemini/look-33-a79cc00f35.png",
    "cutoutImage": "/images/gemini/look-33-a79cc00f35.png",
    "description": "Relaxed dark tartan flannel paired with washed olive wide-leg denim and retro colorblocked sneakers.",
    "items": {
      "top": "p-plaid-flannel",
      "bottom": "p-olive-baggy-jeans",
      "footwear": "p-retro-green-sneaker"
    }
  },
  {
    "id": "look-7",
    "code": "LOOK 07",
    "word": "linen",
    "moodLabel": "Dusty Rose",
    "stageBg": "#EBD6D6",
    "orbLeft": "#FAF0F0",
    "orbRight": "#D9B4B4",
    "pageBg": "#F8F0F0",
    "title": "Dusty Rose Linen Resort",
    "occasion": "Casual",
    "image": "/images/gemini/look-34-6329932111.png",
    "cutoutImage": "/images/gemini/look-34-6329932111.png",
    "description": "Breezy dusty rose linen button-down styled with fluid ivory trousers and crisp white court sneakers.",
    "items": {
      "top": "p-rose-linen",
      "bottom": "p-ivory-trousers",
      "footwear": "p-white-sneaker"
    }
  }
];

export const GEMINI_SPOTLIGHT_SWATCHES = [
  {
    id: "emerald",
    label: "Forest Emerald",
    hex: "#1C4D3B",
    glow: "#34D399",
    title: "Structured Linen Overshirt",
    pricePaise: 249900,
    fitHint: "Recommended Size M · Relaxed drape",
    image: "/images/ghost/structured-linen-overshirt.png",
  },
  {
    id: "espresso",
    label: "Warm Espresso",
    hex: "#5A3E36",
    glow: "#D4A373",
    title: "Espresso Cable-Knit Preppy",
    pricePaise: 369900,
    fitHint: "Recommended Size M · Regular drape",
    image: "/images/gemini/look-32-98e921081f.png",
  },
  {
    id: "rose",
    label: "Dusty Rose",
    hex: "#C5898E",
    glow: "#F2C6CA",
    title: "Dusty Rose Linen Resort",
    pricePaise: 289900,
    fitHint: "Recommended Size L · Breezy fit",
    image: "/images/gemini/look-34-6329932111.png",
  },
  {
    id: "obsidian",
    label: "Ash Graphite",
    hex: "#282027",
    glow: "#CF386D",
    title: "After-Hours Leather Bomber",
    pricePaise: 749900,
    fitHint: "Recommended Size M · Slim cut",
    image: "/images/gemini/look-31-69ed91c940.png",
  },
];

export function getGeminiProduct(id: string): GeminiProduct | undefined {
  return GEMINI_PRODUCTS.find((p) => p.id === id);
}
