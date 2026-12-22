-- Myntra StyleLab — Idempotent Catalog Seed (32 products across 4 categories x 4 occasions)
-- Distribution: 8 tops, 8 bottoms, 8 footwear, 8 accessories (2 per category x occasion pair).
-- Prices are integer INR paise (e.g. 149900 = ₹1,499.00).
-- Safe to re-run: uses ON CONFLICT upserts. Contains NO auth users, passwords, or secrets.
-- Intentionally includes a few out-of-stock sizes (stock_qty = 0) to test size-availability filters.

insert into public.products (
  slug, sku_code, title, brand, description, category, occasion, gender, fit_type,
  color_primary, color_hex, fabric, price_paise, mrp_paise, currency, image_url,
  gallery_urls, style_tags, status
)
values
  -- ==================== TOPS (8: 2 per occasion) ====================
  (
    'roadster-linen-casual-shirt', 'MSL-TOP-001', 'Relaxed Linen Casual Shirt', 'Roadster',
    'Breathable pure linen button-down shirt ideal for weekend outings and layered streetwear.',
    'top', 'casual', 'men', 'relaxed', 'Olive Green', '#556B2F', '100% Linen',
    129900, 199900, 'INR', '/images/catalog/roadster-linen-casual-shirt.jpg',
    array['/images/catalog/roadster-linen-casual-shirt-alt.jpg'],
    array['linen', 'breathable', 'weekend', 'minimal'], 'published'
  ),
  (
    'hrx-heavyweight-cotton-tee', 'MSL-TOP-002', 'Oversized Heavyweight Cotton T-Shirt', 'HRX',
    'Soft 240 GSM combed cotton crew-neck tee with dropped shoulders for relaxed everyday layering.',
    'top', 'casual', 'unisex', 'relaxed', 'Sage Mist', '#9CAF88', '100% Cotton',
    79900, 129900, 'INR', '/images/catalog/hrx-heavyweight-cotton-tee.jpg',
    array['/images/catalog/hrx-heavyweight-cotton-tee-alt.jpg'],
    array['streetwear', 'oversized', 'cotton', 'everyday'], 'published'
  ),
  (
    'anouk-embroidered-festive-kurta', 'MSL-TOP-003', 'Embroidered Silk Blend Kurta', 'Anouk',
    'Straight-cut festive kurta featuring subtle zari yoke embroidery for ethnic celebrations.',
    'top', 'ethnic', 'women', 'regular', 'Maroon', '#7B1E2B', 'Silk Blend',
    189900, 299900, 'INR', '/images/catalog/anouk-embroidered-festive-kurta.jpg',
    array['/images/catalog/anouk-embroidered-festive-kurta-alt.jpg'],
    array['festive', 'zari', 'kurta', 'indian'], 'published'
  ),
  (
    'manyavar-chikankari-mens-kurta', 'MSL-TOP-004', 'Ivory Chikankari Mandarin Kurta', 'Manyavar',
    'Classic mandarin-collar festive kurta finished with tonal thread embroidery and breathable cotton lining.',
    'top', 'ethnic', 'men', 'regular', 'Ivory Gold', '#F5EFE0', 'Cotton Silk',
    229900, 349900, 'INR', '/images/catalog/manyavar-chikankari-mens-kurta.jpg',
    array['/images/catalog/manyavar-chikankari-mens-kurta-alt.jpg'],
    array['ethnic', 'chikankari', 'festive', 'wedding'], 'published'
  ),
  (
    'mango-satin-party-camisole', 'MSL-TOP-005', 'Draped Satin Party Top', 'MANGO',
    'Soft cowl-neck satin top with subtle sheen designed for evening parties and dinners.',
    'top', 'party', 'women', 'slim', 'Champagne Gold', '#D4AF37', 'Satin',
    219900, 329900, 'INR', '/images/catalog/mango-satin-party-camisole.jpg',
    array['/images/catalog/mango-satin-party-camisole-alt.jpg'],
    array['evening', 'satin', 'statement', 'sleek'], 'published'
  ),
  (
    'jack-jones-velvet-party-shirt', 'MSL-TOP-006', 'Midnight Velvet Slim Party Shirt', 'Jack & Jones',
    'Tailored stretch-velvet shirt with matte buttons crafted for cocktail nights and receptions.',
    'top', 'party', 'men', 'slim', 'Midnight Navy', '#1B263B', 'Cotton Velvet',
    259900, 399900, 'INR', '/images/catalog/jack-jones-velvet-party-shirt.jpg',
    array['/images/catalog/jack-jones-velvet-party-shirt-alt.jpg'],
    array['party', 'velvet', 'cocktail', 'tailored'], 'published'
  ),
  (
    'van-heusen-oxford-office-shirt', 'MSL-TOP-007', 'Crisp Cotton Oxford Office Shirt', 'Van Heusen',
    'Wrinkle-resistant tailored oxford shirt engineered for crisp all-day office comfort.',
    'top', 'office', 'unisex', 'regular', 'Sky Blue', '#7EA8BE', '100% Cotton',
    159900, 249900, 'INR', '/images/catalog/van-heusen-oxford-office-shirt.jpg',
    array['/images/catalog/van-heusen-oxford-office-shirt-alt.jpg'],
    array['workwear', 'tailored', 'oxford', 'formal'], 'published'
  ),
  (
    'allen-solly-poplin-wrap-blouse', 'MSL-TOP-008', 'Structured Poplin Work Blouse', 'Allen Solly Woman',
    'Minimalist notched-collar cotton poplin blouse that layers cleanly under structured blazers.',
    'top', 'office', 'women', 'regular', 'Pearl White', '#FAFAFA', 'Cotton Poplin',
    144900, 219900, 'INR', '/images/catalog/allen-solly-poplin-wrap-blouse.jpg',
    array['/images/catalog/allen-solly-poplin-wrap-blouse-alt.jpg'],
    array['workwear', 'blouse', 'minimal', 'crisp'], 'published'
  ),

  -- ==================== BOTTOMS (8: 2 per occasion) ====================
  (
    'levis-511-washed-denim', 'MSL-BTM-001', 'Mid-Rise Tapered Blue Jeans', 'Levi''s',
    'Everyday stretch denim with a clean tapered leg that pairs effortlessly with shirts and tees.',
    'bottom', 'casual', 'unisex', 'regular', 'Indigo Blue', '#2C3E50', '98% Cotton, 2% Elastane',
    249900, 359900, 'INR', '/images/catalog/levis-511-washed-denim.jpg',
    array['/images/catalog/levis-511-washed-denim-alt.jpg'],
    array['denim', 'everyday', 'tapered', 'classic'], 'published'
  ),
  (
    'roadster-parachutes-cargo-pants', 'MSL-BTM-002', 'Relaxed Utility Cargo Trousers', 'Roadster',
    'Garment-dyed twill cargo pants with gusseted pockets and cinch ankle drawcords.',
    'bottom', 'casual', 'unisex', 'relaxed', 'Sand Khaki', '#C2B280', '100% Cotton Twill',
    169900, 259900, 'INR', '/images/catalog/roadster-parachutes-cargo-pants.jpg',
    array['/images/catalog/roadster-parachutes-cargo-pants-alt.jpg'],
    array['cargo', 'utility', 'streetwear', 'relaxed'], 'published'
  ),
  (
    'biba-ivory-palazzo-trousers', 'MSL-BTM-003', 'Flared Cotton Palazzo Trousers', 'Biba',
    'Airy ankle-length ivory palazzos with elasticated waistband to complement festive kurtas.',
    'bottom', 'ethnic', 'women', 'relaxed', 'Ivory', '#F8F4EC', 'Cotton Viscose',
    119900, 179900, 'INR', '/images/catalog/biba-ivory-palazzo-trousers.jpg',
    array['/images/catalog/biba-ivory-palazzo-trousers-alt.jpg'],
    array['ethnic', 'palazzo', 'festive', 'comfortable'], 'published'
  ),
  (
    'manyavar-raw-silk-churidar', 'MSL-BTM-004', 'Classic Raw Silk Tapered Pyjama', 'Manyavar',
    'Comfortable ethnic drawstring trousers with clean tapered hems made for long festive kurtas.',
    'bottom', 'ethnic', 'men', 'regular', 'Warm Cream', '#EDE4D3', 'Art Silk',
    139900, 209900, 'INR', '/images/catalog/manyavar-raw-silk-churidar.jpg',
    array['/images/catalog/manyavar-raw-silk-churidar-alt.jpg'],
    array['ethnic', 'pyjama', 'wedding', 'classic'], 'published'
  ),
  (
    'marks-spencer-pleated-party-trousers', 'MSL-BTM-005', 'High-Waist Wide-Leg Party Trousers', 'Marks & Spencer',
    'Structured wide-leg trousers with crisp front pleats for polished party silhouettes.',
    'bottom', 'party', 'unisex', 'relaxed', 'Jet Black', '#141414', 'Poly Viscose',
    279900, 399900, 'INR', '/images/catalog/marks-spencer-pleated-party-trousers.jpg',
    array['/images/catalog/marks-spencer-pleated-party-trousers-alt.jpg'],
    array['evening', 'pleated', 'monochrome', 'wide-leg'], 'published'
  ),
  (
    'vero-moda-metallic-midi-skirt', 'MSL-BTM-006', 'Pleated Satin Evening Midi Skirt', 'Vero Moda',
    'Fluid high-waist midi skirt with subtle lustre that catches light at cocktail events.',
    'bottom', 'party', 'women', 'regular', 'Emerald Green', '#0F5132', 'Poly Satin',
    239900, 349900, 'INR', '/images/catalog/vero-moda-metallic-midi-skirt.jpg',
    array['/images/catalog/vero-moda-metallic-midi-skirt-alt.jpg'],
    array['party', 'skirt', 'satin', 'evening'], 'published'
  ),
  (
    'allen-solly-tailored-chinos', 'MSL-BTM-007', 'Slim Fit Tailored Office Chinos', 'Allen Solly',
    'Smart stretch-twill chinos designed for desk-to-dinner versatility with sharp drape.',
    'bottom', 'office', 'men', 'slim', 'Charcoal Grey', '#36454F', 'Cotton Twill',
    179900, 269900, 'INR', '/images/catalog/allen-solly-tailored-chinos.jpg',
    array['/images/catalog/allen-solly-tailored-chinos-alt.jpg'],
    array['workwear', 'chinos', 'smart-casual', 'tailored'], 'published'
  ),
  (
    'van-heusen-cigarette-trousers', 'MSL-BTM-008', 'Ankle-Length Tailored Work Trousers', 'Van Heusen Woman',
    'Sharp mid-rise cigarette trousers with hidden hook closure and slight stretch for desk comfort.',
    'bottom', 'office', 'women', 'slim', 'Espresso Taupe', '#4E433E', 'Viscose Blend',
    189900, 289900, 'INR', '/images/catalog/van-heusen-cigarette-trousers.jpg',
    array['/images/catalog/van-heusen-cigarette-trousers-alt.jpg'],
    array['workwear', 'trousers', 'tailored', 'formal'], 'published'
  ),

  -- ==================== FOOTWEAR (8: 2 per occasion) ====================
  (
    'puma-minimal-white-sneakers', 'MSL-FTW-001', 'Minimalist Leather Low Sneakers', 'Puma',
    'Clean white court sneakers with cushioned footbed suitable for all-day casual wear.',
    'footwear', 'casual', 'unisex', 'regular', 'White', '#F5F5F5', 'Synthetic Leather',
    349900, 499900, 'INR', '/images/catalog/puma-minimal-white-sneakers.jpg',
    array['/images/catalog/puma-minimal-white-sneakers-alt.jpg'],
    array['sneakers', 'minimal', 'white', 'everyday'], 'published'
  ),
  (
    'nike-retro-canvas-slipons', 'MSL-FTW-002', 'Retro Suede Trim Casual Sneakers', 'New Balance',
    'Lightweight everyday trainers combining breathable mesh uppers with retro suede overlays.',
    'footwear', 'casual', 'unisex', 'regular', 'Stone Grey', '#A8A8A0', 'Mesh & Suede',
    459900, 649900, 'INR', '/images/catalog/nike-retro-canvas-slipons.jpg',
    array['/images/catalog/nike-retro-canvas-slipons-alt.jpg'],
    array['sneakers', 'retro', 'comfortable', 'weekend'], 'published'
  ),
  (
    'house-of-pataudi-mojaris', 'MSL-FTW-003', 'Handcrafted Embroidered Juttis', 'House of Pataudi',
    'Artisanal ethnic juttis with cushioned lining built to pair with kurtas and festive sets.',
    'footwear', 'ethnic', 'unisex', 'regular', 'Tan Gold', '#C19A6B', 'Vegan Leather & Threadwork',
    169900, 249900, 'INR', '/images/catalog/house-of-pataudi-mojaris.jpg',
    array['/images/catalog/house-of-pataudi-mojaris-alt.jpg'],
    array['ethnic', 'festive', 'handcrafted', 'jutti'], 'published'
  ),
  (
    'fizzy-goblet-mirrorwork-mules', 'MSL-FTW-004', 'Festive Mirrorwork Ethnic Mules', 'Anouk Footwear',
    'Easy slip-on pointed mules embellished with fine mirrorwork for weddings and sangeet nights.',
    'footwear', 'ethnic', 'women', 'regular', 'Rose Copper', '#B76E79', 'Embroidered Fabric',
    189900, 279900, 'INR', '/images/catalog/fizzy-goblet-mirrorwork-mules.jpg',
    array['/images/catalog/fizzy-goblet-mirrorwork-mules-alt.jpg'],
    array['ethnic', 'mules', 'mirrorwork', 'festive'], 'published'
  ),
  (
    'aldo-strappy-party-heels', 'MSL-FTW-005', 'Metallic Block-Heel Sandals', 'ALDO',
    'Balanced block-heel sandals offering party glamour without sacrificing comfort.',
    'footwear', 'party', 'women', 'regular', 'Metallic Silver', '#C0C0C0', 'PU Leather',
    429900, 599900, 'INR', '/images/catalog/aldo-strappy-party-heels.jpg',
    array['/images/catalog/aldo-strappy-party-heels-alt.jpg'],
    array['evening', 'heels', 'metallic', 'party'], 'published'
  ),
  (
    'steve-madden-patent-chelsea-boots', 'MSL-FTW-006', 'Gloss Leather Chelsea Party Boots', 'Steve Madden',
    'Sleek ankle Chelsea boots with stacked low heel built for sharp night-out outfits.',
    'footwear', 'party', 'men', 'slim', 'Obsidian Black', '#101010', 'Genuine Leather',
    549900, 799900, 'INR', '/images/catalog/steve-madden-patent-chelsea-boots.jpg',
    array['/images/catalog/steve-madden-patent-chelsea-boots-alt.jpg'],
    array['party', 'boots', 'chelsea', 'evening'], 'published'
  ),
  (
    'clarks-penny-office-loafers', 'MSL-FTW-007', 'Classic Leather Penny Loafers', 'Clarks',
    'Sleek slip-on leather loafers with flexible sole for formal and smart-casual offices.',
    'footwear', 'office', 'unisex', 'regular', 'Espresso Brown', '#4B3621', 'Genuine Leather',
    499900, 699900, 'INR', '/images/catalog/clarks-penny-office-loafers.jpg',
    array['/images/catalog/clarks-penny-office-loafers-alt.jpg'],
    array['workwear', 'loafers', 'leather', 'formal'], 'published'
  ),
  (
    'hush-puppies-pointed-work-flats', 'MSL-FTW-008', 'Cushioned Pointed Work Flats', 'Hush Puppies',
    'Arch-support matte leather flats crafted for commute-friendly office dressing.',
    'footwear', 'office', 'women', 'regular', 'Classic Nude', '#C8A98E', 'Soft Leather',
    329900, 449900, 'INR', '/images/catalog/hush-puppies-pointed-work-flats.jpg',
    array['/images/catalog/hush-puppies-pointed-work-flats-alt.jpg'],
    array['workwear', 'flats', 'comfort', 'office'], 'published'
  ),

  -- ==================== ACCESSORIES (8: 2 per occasion) ====================
  (
    'fossil-canvas-crossbody', 'MSL-ACC-001', 'Structured Everyday Crossbody Bag', 'Fossil',
    'Compact crossbody bag with adjustable strap for hands-free casual outings.',
    'accessory', 'casual', 'unisex', 'regular', 'Warm Beige', '#D8C3A5', 'Canvas & Trim',
    229900, 349900, 'INR', '/images/catalog/fossil-canvas-crossbody.jpg',
    array['/images/catalog/fossil-canvas-crossbody-alt.jpg'],
    array['bag', 'casual', 'minimal', 'travel'], 'published'
  ),
  (
    'rayban-classic-tortoise-sunglasses', 'MSL-ACC-002', 'UV400 Classic Square Sunglasses', 'Fastrack',
    'Lightweight acetate frames with polarized dark lenses designed for sunny weekend wear.',
    'accessory', 'casual', 'unisex', 'regular', 'Tortoise Brown', '#6E472B', 'Acetate',
    149900, 219900, 'INR', '/images/catalog/rayban-classic-tortoise-sunglasses.jpg',
    array['/images/catalog/rayban-classic-tortoise-sunglasses-alt.jpg'],
    array['sunglasses', 'weekend', 'retro', 'casual'], 'published'
  ),
  (
    'zaveri-kundan-jhumkas', 'MSL-ACC-003', 'Antique Gold Pearl Jhumkas', 'Zaveri Pearls',
    'Lightweight statement ethnic earrings finished with pearl drops for festive looks.',
    'accessory', 'ethnic', 'women', 'regular', 'Antique Gold', '#B8860B', 'Gold-Plated Alloy',
    79900, 149900, 'INR', '/images/catalog/zaveri-kundan-jhumkas.jpg',
    array['/images/catalog/zaveri-kundan-jhumkas-alt.jpg'],
    array['jewelry', 'ethnic', 'festive', 'statement'], 'published'
  ),
  (
    'manyavar-brocade-pocket-square', 'MSL-ACC-004', 'Silk Brocade Pocket Square & Brooch Set', 'Manyavar',
    'Woven ethnic silk pocket square paired with an antique brass lapel pin for kurta jackets.',
    'accessory', 'ethnic', 'men', 'regular', 'Royal Saffron', '#C68627', 'Banarasi Silk',
    89900, 139900, 'INR', '/images/catalog/manyavar-brocade-pocket-square.jpg',
    array['/images/catalog/manyavar-brocade-pocket-square-alt.jpg'],
    array['ethnic', 'wedding', 'brocade', 'set'], 'published'
  ),
  (
    'accessorize-crystal-clutch', 'MSL-ACC-005', 'Shimmer Box Party Clutch', 'Accessorize',
    'Compact metallic clutch with detachable chain strap for evening occasions.',
    'accessory', 'party', 'unisex', 'regular', 'Onyx Black', '#1C1C1C', 'Metal & Satin',
    199900, 299900, 'INR', '/images/catalog/accessorize-crystal-clutch.jpg',
    array['/images/catalog/accessorize-crystal-clutch-alt.jpg'],
    array['party', 'clutch', 'evening', 'sleek'], 'published'
  ),
  (
    'swarovski-minimal-layer-necklace', 'MSL-ACC-006', 'Crystal Drop Layered Chain Necklace', 'DressBerry Luxe',
    'Fine dual-strand silver-tone necklace that elevates satin tops and cocktail dresses.',
    'accessory', 'party', 'women', 'regular', 'Polished Silver', '#D3D3D3', 'Rhodium-Plated Brass',
    119900, 189900, 'INR', '/images/catalog/swarovski-minimal-layer-necklace.jpg',
    array['/images/catalog/swarovski-minimal-layer-necklace-alt.jpg'],
    array['jewelry', 'party', 'minimal', 'silver'], 'published'
  ),
  (
    'titan-minimalist-watch', 'MSL-ACC-007', 'Minimal Leather Strap Analog Watch', 'Titan',
    'Clean dial analog watch with brushed steel case built for professional styling.',
    'accessory', 'office', 'unisex', 'regular', 'Slate Black', '#2B2D42', 'Stainless Steel & Leather',
    399900, 529900, 'INR', '/images/catalog/titan-minimalist-watch.jpg',
    array['/images/catalog/titan-minimalist-watch-alt.jpg'],
    array['watch', 'workwear', 'classic', 'minimal'], 'published'
  ),
  (
    'da-milano-leather-work-belt', 'MSL-ACC-008', 'Reversible Full-Grain Leather Belt', 'Da Milano',
    'Reversible black-and-tan office belt with brushed gunmetal buckle for everyday tailoring.',
    'accessory', 'office', 'unisex', 'regular', 'Black / Tan', '#222222', 'Full-Grain Leather',
    159900, 229900, 'INR', '/images/catalog/da-milano-leather-work-belt.jpg',
    array['/images/catalog/da-milano-leather-work-belt-alt.jpg'],
    array['belt', 'workwear', 'leather', 'reversible'], 'published'
  )
on conflict (slug) do update set
  title = excluded.title,
  brand = excluded.brand,
  description = excluded.description,
  category = excluded.category,
  occasion = excluded.occasion,
  gender = excluded.gender,
  fit_type = excluded.fit_type,
  color_primary = excluded.color_primary,
  color_hex = excluded.color_hex,
  fabric = excluded.fabric,
  price_paise = excluded.price_paise,
  mrp_paise = excluded.mrp_paise,
  image_url = excluded.image_url,
  gallery_urls = excluded.gallery_urls,
  style_tags = excluded.style_tags,
  status = excluded.status;

-- ==================== PRODUCT-SPECIFIC SIZES ====================

-- Tops: XS, S, M, L, XL, XXL with chest measurements + height/weight advisor ranges
insert into public.product_sizes (
  product_id, size_label, size_type, stock_qty, price_delta_paise,
  chest_cm, recommended_min_height_cm, recommended_max_height_cm,
  recommended_min_weight_kg, recommended_max_weight_kg, sort_order
)
select
  p.id,
  s.size_label,
  'apparel',
  case
    -- Demonstrate one intentionally out-of-stock size on a popular top
    when p.slug = 'mango-satin-party-camisole' and s.size_label = 'XL' then 0
    when p.slug = 'hrx-heavyweight-cotton-tee' and s.size_label = 'XS' then 0
    else s.stock_qty
  end,
  0,
  s.chest_cm,
  s.min_h, s.max_h, s.min_w, s.max_w,
  s.sort_order
from public.products p
cross join (
  values
    ('XS',  6,  86.0, 148, 160, 40.0, 50.0, 1),
    ('S',  12,  91.0, 155, 168, 46.0, 60.0, 2),
    ('M',  18,  97.0, 163, 176, 56.0, 72.0, 3),
    ('L',  15, 103.0, 170, 184, 68.0, 84.0, 4),
    ('XL', 10, 109.0, 175, 192, 80.0, 98.0, 5),
    ('XXL', 5, 115.0, 178, 198, 92.0, 114.0, 6)
) as s(size_label, stock_qty, chest_cm, min_h, max_h, min_w, max_w, sort_order)
where p.category = 'top'
on conflict (product_id, size_label) do update set
  stock_qty = excluded.stock_qty,
  chest_cm = excluded.chest_cm,
  recommended_min_height_cm = excluded.recommended_min_height_cm,
  recommended_max_height_cm = excluded.recommended_max_height_cm,
  recommended_min_weight_kg = excluded.recommended_min_weight_kg,
  recommended_max_weight_kg = excluded.recommended_max_weight_kg,
  sort_order = excluded.sort_order;

-- Bottoms: S, M, L, XL with waist/hip measurements + height/weight advisor ranges
insert into public.product_sizes (
  product_id, size_label, size_type, stock_qty, price_delta_paise,
  waist_cm, hip_cm, recommended_min_height_cm, recommended_max_height_cm,
  recommended_min_weight_kg, recommended_max_weight_kg, sort_order
)
select
  p.id,
  s.size_label,
  'apparel',
  case
    when p.slug = 'levis-511-washed-denim' and s.size_label = 'S' then 0
    when p.slug = 'allen-solly-tailored-chinos' and s.size_label = 'XL' then 0
    else s.stock_qty
  end,
  0,
  s.waist_cm, s.hip_cm,
  s.min_h, s.max_h, s.min_w, s.max_w,
  s.sort_order
from public.products p
cross join (
  values
    ('S',  11, 76.0,  92.0, 155, 168, 46.0, 60.0, 1),
    ('M',  16, 81.0,  97.0, 163, 176, 56.0, 72.0, 2),
    ('L',  14, 86.0, 103.0, 170, 184, 68.0, 84.0, 3),
    ('XL',  9, 92.0, 109.0, 175, 192, 80.0, 98.0, 4)
) as s(size_label, stock_qty, waist_cm, hip_cm, min_h, max_h, min_w, max_w, sort_order)
where p.category = 'bottom'
on conflict (product_id, size_label) do update set
  stock_qty = excluded.stock_qty,
  waist_cm = excluded.waist_cm,
  hip_cm = excluded.hip_cm,
  recommended_min_height_cm = excluded.recommended_min_height_cm,
  recommended_max_height_cm = excluded.recommended_max_height_cm,
  recommended_min_weight_kg = excluded.recommended_min_weight_kg,
  recommended_max_weight_kg = excluded.recommended_max_weight_kg,
  sort_order = excluded.sort_order;

-- Footwear: UK6..UK11 (with one out-of-stock example for availability testing)
insert into public.product_sizes (
  product_id, size_label, size_type, stock_qty, price_delta_paise, sort_order
)
select
  p.id,
  s.size_label,
  'footwear',
  case
    when p.slug = 'puma-minimal-white-sneakers' and s.size_label = 'UK11' then 0
    when p.slug = 'aldo-strappy-party-heels' and s.size_label = 'UK6' then 0
    else s.stock_qty
  end,
  0,
  s.sort_order
from public.products p
cross join (
  values
    ('UK6',   8, 1),
    ('UK7',  12, 2),
    ('UK8',  14, 3),
    ('UK9',  10, 4),
    ('UK10',  6, 5),
    ('UK11',  4, 6)
) as s(size_label, stock_qty, sort_order)
where p.category = 'footwear'
on conflict (product_id, size_label) do update set
  stock_qty = excluded.stock_qty,
  sort_order = excluded.sort_order;

-- Accessories: belts have waist sizes (30/32/34/36); other accessories are FREE one-size
insert into public.product_sizes (
  product_id, size_label, size_type, stock_qty, price_delta_paise, waist_cm, sort_order
)
select p.id, s.size_label, 'waist', s.stock_qty, 0, s.waist_cm, s.sort_order
from public.products p
cross join (
  values
    ('30', 10, 76.0, 1),
    ('32', 14, 81.0, 2),
    ('34', 12, 86.0, 3),
    ('36',  8, 92.0, 4)
) as s(size_label, stock_qty, waist_cm, sort_order)
where p.slug = 'da-milano-leather-work-belt'
on conflict (product_id, size_label) do update set
  stock_qty = excluded.stock_qty,
  waist_cm = excluded.waist_cm,
  sort_order = excluded.sort_order;

insert into public.product_sizes (
  product_id, size_label, size_type, stock_qty, price_delta_paise, sort_order
)
select p.id, 'FREE', 'one_size', 25, 0, 1
from public.products p
where p.category = 'accessory'
  and p.slug <> 'da-milano-leather-work-belt'
on conflict (product_id, size_label) do update set
  stock_qty = excluded.stock_qty,
  sort_order = excluded.sort_order;
