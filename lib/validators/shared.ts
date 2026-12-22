import { z } from "zod";
import {
  EXCHANGE_ACTIONS,
  FIT_RATINGS,
  FIT_TYPES,
  GENDERS,
  OCCASIONS,
  OUTFIT_SLOTS,
  OUTFIT_VISIBILITIES,
  PRODUCT_CATEGORIES,
  REQUIRED_OUTFIT_SLOTS,
  RETURN_REASONS,
} from "@/types/domain";

const uuidSchema = z.uuid();

const paiseIntSchema = z
  .number()
  .int()
  .safe()
  .nonnegative();

// Email / Password Auth (MVP)
const emailSchema = z.string().trim().toLowerCase().pipe(z.email());

export const signUpSchema = z.object({
  email: emailSchema,
  password: z.string().min(8).max(72),
  fullName: z.string().trim().min(1).max(120).optional(),
});

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(72),
});

// Catalog Query Filters
export const productQuerySchema = z
  .object({
    category: z.enum(PRODUCT_CATEGORIES).optional(),
    occasion: z.enum(OCCASIONS).optional(),
    gender: z.enum(GENDERS).optional(),
    minPricePaise: z.coerce.number().int().safe().nonnegative().optional(),
    maxPricePaise: z.coerce.number().int().safe().nonnegative().optional(),
    size: z.string().trim().min(1).max(12).transform((v) => v.toUpperCase()).optional(),
    q: z.string().trim().min(1).max(100).optional(),
    sort: z.enum(["newest", "price_asc", "price_desc"]).default("newest"),
    page: z.coerce.number().int().min(1).max(500).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(12),
  })
  .refine(
    (data) =>
      data.minPricePaise === undefined ||
      data.maxPricePaise === undefined ||
      data.minPricePaise <= data.maxPricePaise,
    {
      message: "minPricePaise must be less than or equal to maxPricePaise",
      path: ["maxPricePaise"],
    }
  );

// Outfit Builder (1 item per slot; 'top' and 'bottom' required; 'footwear' and 'accessory' optional)
export const outfitItemInputSchema = z.object({
  slot: z.enum(OUTFIT_SLOTS),
  productId: uuidSchema,
  productSizeId: uuidSchema.nullable().optional(),
});

export const outfitItemsSchema = z
  .array(outfitItemInputSchema)
  .min(2)
  .max(4)
  .superRefine((items, ctx) => {
    const seenSlots = new Set<string>();
    const seenProducts = new Set<string>();

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (seenSlots.has(item.slot)) {
        ctx.addIssue({
          code: "custom",
          message: `Duplicate slot '${item.slot}' — only one item per slot is allowed`,
          path: [i, "slot"],
        });
      }
      seenSlots.add(item.slot);

      if (seenProducts.has(item.productId)) {
        ctx.addIssue({
          code: "custom",
          message: "Duplicate product across outfit slots is not allowed",
          path: [i, "productId"],
        });
      }
      seenProducts.add(item.productId);
    }

    for (const requiredSlot of REQUIRED_OUTFIT_SLOTS) {
      if (!seenSlots.has(requiredSlot)) {
        ctx.addIssue({
          code: "custom",
          message: `Outfit must include a '${requiredSlot}' item`,
          path: [],
        });
      }
    }
  });

export const createOutfitSchema = z.object({
  title: z.string().trim().min(1).max(100),
  occasion: z.enum(OCCASIONS).nullable().optional(),
  notes: z.string().trim().max(500).nullable().optional(),
  visibility: z.enum(OUTFIT_VISIBILITIES).default("private"),
  items: outfitItemsSchema,
});

export const updateOutfitSchema = z
  .object({
    title: z.string().trim().min(1).max(100).optional(),
    occasion: z.enum(OCCASIONS).nullable().optional(),
    notes: z.string().trim().max(500).nullable().optional(),
    visibility: z.enum(OUTFIT_VISIBILITIES).optional(),
    items: outfitItemsSchema.optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field must be provided for update",
  });

export const shareTokenSchema = z
  .string()
  .trim()
  .min(22)
  .max(64)
  .regex(/^[A-Za-z0-9_-]+$/);

// Smart Size & Fit Advisor
export const fitProfileInputSchema = z.object({
  heightCm: z.number().min(120).max(230),
  weightKg: z.number().min(30).max(200),
  preferredFit: z.enum(FIT_TYPES),
  chestCm: z.number().min(60).max(160).nullable().optional(),
  waistCm: z.number().min(50).max(150).nullable().optional(),
  hipCm: z.number().min(65).max(170).nullable().optional(),
});

export const fitRecommendationRequestSchema = fitProfileInputSchema.extend({
  productId: uuidSchema.optional(),
});

export const fitRecommendRequestSchema = fitRecommendationRequestSchema.required({
  productId: true,
});

// Cart
export const addToCartSchema = z.object({
  productId: uuidSchema,
  productSizeId: uuidSchema,
  quantity: z.number().int().min(1).max(10).default(1),
  sourceOutfitId: uuidSchema.nullable().optional(),
});

export const updateCartItemSchema = z.object({
  quantity: z.number().int().min(1).max(10),
});

// Mock Checkout
export const shippingAddressSchema = z.object({
  line1: z.string().trim().min(3).max(200),
  line2: z.string().trim().max(200).optional(),
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(80),
  postalCode: z.string().trim().regex(/^[1-9][0-9]{5}$/, "Enter a valid 6-digit Indian PIN code"),
  phone: z.string().trim().regex(/^[6-9][0-9]{9}$/, "Enter a valid 10-digit Indian mobile number"),
});

export const checkoutSchema = z.object({
  shippingName: z.string().trim().min(1).max(120),
  shippingAddress: shippingAddressSchema,
  idempotencyKey: z.string().trim().min(8).max(128).optional(),
});

// Post-order Fit Feedback (allowed on confirmed, shipped, delivered, returned orders)
export const fitFeedbackSchema = z
  .object({
    orderItemId: uuidSchema,
    orderId: uuidSchema.optional(),
    fitRating: z.enum(FIT_RATINGS),
    wouldExchangeSize: z.enum(EXCHANGE_ACTIONS).nullable().optional(),
    isReturnRequested: z.boolean().default(false),
    returnReason: z.enum(RETURN_REASONS).default("none"),
    comment: z.string().trim().max(500).nullable().optional(),
  })
  .refine(
    (data) => !data.isReturnRequested || data.returnReason !== "none",
    {
      message: "returnReason is required when isReturnRequested is true",
      path: ["returnReason"],
    }
  );

// Insights query (admin-only route)
function isValidCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value);
}

const isoDateParamSchema = z
  .string()
  .trim()
  .refine(isValidCalendarDate, "Expected a valid calendar date in YYYY-MM-DD format");

export const insightsQuerySchema = z
  .object({
    days: z.coerce.number().int().min(1).max(365).optional(),
    from: isoDateParamSchema.optional(),
    to: isoDateParamSchema.optional(),
    category: z.enum(PRODUCT_CATEGORIES).optional(),
    occasion: z.enum(OCCASIONS).optional(),
  })
  .refine(
    (data) => data.from === undefined || data.to === undefined || data.from <= data.to,
    {
      message: "from date must be on or before to date",
      path: ["to"],
    }
  );

// Re-export for convenience in server validation
export { paiseIntSchema };
