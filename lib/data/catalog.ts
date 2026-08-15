import type { Category, Product } from "@/lib/types";

/**
 * Everything here is generated from a fixed seed. No Math.random, no Date.now —
 * the same catalog is produced on the server, at build time, and in the browser,
 * which keeps React hydration happy and makes the demo reproducible.
 */

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(20260814);

const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(rand() * arr.length)];
const between = (min: number, max: number) => min + Math.floor(rand() * (max - min + 1));

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export const CATEGORIES: Category[] = [
  {
    slug: "apparel",
    name: "Apparel",
    blurb: "Considered basics and statement layers, cut from natural fibres.",
    image: "https://picsum.photos/seed/aurora-apparel/1200/800",
    subcategories: ["Knitwear", "Shirts", "Outerwear", "Trousers", "T-Shirts"],
  },
  {
    slug: "footwear",
    name: "Footwear",
    blurb: "Resolable soles, full-grain leather, and a break-in period worth it.",
    image: "https://picsum.photos/seed/aurora-footwear/1200/800",
    subcategories: ["Sneakers", "Boots", "Loafers", "Sandals"],
  },
  {
    slug: "electronics",
    name: "Electronics",
    blurb: "Quietly powerful hardware that gets out of your way.",
    image: "https://picsum.photos/seed/aurora-electronics/1200/800",
    subcategories: ["Audio", "Displays", "Keyboards", "Cameras", "Wearables"],
  },
  {
    slug: "home",
    name: "Home & Kitchen",
    blurb: "Objects for the rooms you actually spend time in.",
    image: "https://picsum.photos/seed/aurora-home/1200/800",
    subcategories: ["Cookware", "Lighting", "Textiles", "Tableware", "Storage"],
  },
  {
    slug: "outdoors",
    name: "Outdoors",
    blurb: "Tested above the treeline, in weather nobody asked for.",
    image: "https://picsum.photos/seed/aurora-outdoors/1200/800",
    subcategories: ["Packs", "Shelter", "Insulation", "Navigation"],
  },
  {
    slug: "beauty",
    name: "Beauty",
    blurb: "Short ingredient lists. Refillable where it counts.",
    image: "https://picsum.photos/seed/aurora-beauty/1200/800",
    subcategories: ["Skincare", "Fragrance", "Haircare", "Bath"],
  },
  {
    slug: "accessories",
    name: "Accessories",
    blurb: "The small things you carry every single day.",
    image: "https://picsum.photos/seed/aurora-accessories/1200/800",
    subcategories: ["Bags", "Wallets", "Eyewear", "Watches", "Belts"],
  },
  {
    slug: "stationery",
    name: "Stationery",
    blurb: "Paper, ink, and tools for thinking on a desk.",
    image: "https://picsum.photos/seed/aurora-stationery/1200/800",
    subcategories: ["Notebooks", "Pens", "Desk", "Paper"],
  },
];

const BRANDS_BY_CATEGORY: Record<string, string[]> = {
  apparel: ["Northgate", "Merrow & Co", "Stille", "Fold Studio", "Halden"],
  footwear: ["Brackett", "Vellum", "Ridgeway", "Corso", "Lastworks"],
  electronics: ["Kestrel Audio", "Nimbus", "Orbit Labs", "Halcyon", "Tessellate"],
  home: ["Ember & Oak", "Copperline", "Marlow House", "Kiln", "Verdant"],
  outdoors: ["Treeline", "Cairn", "Northbound", "Summit Nine", "Wilder"],
  beauty: ["Aster & Ash", "Lumen", "Salt Grove", "Peony Lab", "Clearwater"],
  accessories: ["Tanner Row", "Fieldnote", "Marque", "Bellwether", "Otto"],
  stationery: ["Foolscap", "Quire", "Grid & Rule", "Inkwell Press", "Margin"],
};

/** [noun, subcategory, adjectives...] tuples per category. */
const PRODUCT_NOUNS: Record<string, [string, string][]> = {
  apparel: [
    ["Lambswool Crew", "Knitwear"],
    ["Fisherman Sweater", "Knitwear"],
    ["Merino Half-Zip", "Knitwear"],
    ["Oxford Shirt", "Shirts"],
    ["Flannel Overshirt", "Shirts"],
    ["Linen Camp Shirt", "Shirts"],
    ["Waxed Field Jacket", "Outerwear"],
    ["Down Liner", "Outerwear"],
    ["Chore Coat", "Outerwear"],
    ["Selvedge Denim", "Trousers"],
    ["Pleated Trouser", "Trousers"],
    ["Fatigue Pant", "Trousers"],
    ["Heavyweight Tee", "T-Shirts"],
    ["Pocket Tee", "T-Shirts"],
  ],
  footwear: [
    ["Court Sneaker", "Sneakers"],
    ["Runner", "Sneakers"],
    ["Canvas Low", "Sneakers"],
    ["Service Boot", "Boots"],
    ["Chelsea Boot", "Boots"],
    ["Hiker", "Boots"],
    ["Penny Loafer", "Loafers"],
    ["Driving Shoe", "Loafers"],
    ["Leather Sandal", "Sandals"],
  ],
  electronics: [
    ["Studio Headphones", "Audio"],
    ["Bookshelf Speaker", "Audio"],
    ["Field Recorder", "Audio"],
    ["Wireless Earbuds", "Audio"],
    ["4K Monitor", "Displays"],
    ["Portable Display", "Displays"],
    ["Mechanical Keyboard", "Keyboards"],
    ["Low-Profile Keyboard", "Keyboards"],
    ["Rangefinder Camera", "Cameras"],
    ["Compact Zoom", "Cameras"],
    ["Fitness Band", "Wearables"],
    ["Titanium Smartwatch", "Wearables"],
  ],
  home: [
    ["Carbon Steel Pan", "Cookware"],
    ["Dutch Oven", "Cookware"],
    ["Chef's Knife", "Cookware"],
    ["Table Lamp", "Lighting"],
    ["Paper Pendant", "Lighting"],
    ["Linen Duvet", "Textiles"],
    ["Waffle Towel Set", "Textiles"],
    ["Stoneware Bowls", "Tableware"],
    ["Glass Tumblers", "Tableware"],
    ["Rattan Basket", "Storage"],
    ["Oak Shelf", "Storage"],
  ],
  outdoors: [
    ["Alpine Pack", "Packs"],
    ["Daypack", "Packs"],
    ["Duffel", "Packs"],
    ["Two-Person Tent", "Shelter"],
    ["Tarp Shelter", "Shelter"],
    ["Down Sleeping Bag", "Insulation"],
    ["Synthetic Puffy", "Insulation"],
    ["Baseplate Compass", "Navigation"],
    ["Trail GPS", "Navigation"],
  ],
  beauty: [
    ["Barrier Cream", "Skincare"],
    ["Vitamin C Serum", "Skincare"],
    ["Gentle Cleanser", "Skincare"],
    ["Eau de Parfum", "Fragrance"],
    ["Solid Cologne", "Fragrance"],
    ["Repair Shampoo", "Haircare"],
    ["Sea Salt Spray", "Haircare"],
    ["Bath Soak", "Bath"],
    ["Olive Soap Bar", "Bath"],
  ],
  accessories: [
    ["Weekender Bag", "Bags"],
    ["Canvas Tote", "Bags"],
    ["Roll-Top Backpack", "Bags"],
    ["Bifold Wallet", "Wallets"],
    ["Card Holder", "Wallets"],
    ["Acetate Sunglasses", "Eyewear"],
    ["Reading Glasses", "Eyewear"],
    ["Field Watch", "Watches"],
    ["Dive Watch", "Watches"],
    ["Bridle Belt", "Belts"],
  ],
  stationery: [
    ["Dot Grid Notebook", "Notebooks"],
    ["Pocket Memo", "Notebooks"],
    ["Hardcover Journal", "Notebooks"],
    ["Fountain Pen", "Pens"],
    ["Gel Rollerball", "Pens"],
    ["Mechanical Pencil", "Pens"],
    ["Desk Mat", "Desk"],
    ["Brass Ruler", "Desk"],
    ["Letterpress Cards", "Paper"],
  ],
};

const MODIFIERS = [
  "Classic",
  "Everyday",
  "Heritage",
  "Featherweight",
  "Expedition",
  "Signature",
  "Weekend",
  "Utility",
  "Alpine",
  "Studio",
  "Coastal",
  "Midnight",
  "Original",
  "Pro",
];

const COLOR_POOL = [
  "Charcoal",
  "Bone",
  "Olive",
  "Navy",
  "Rust",
  "Sand",
  "Forest",
  "Black",
  "Ecru",
  "Slate",
  "Clay",
  "Ink",
];

const CLOTHING_SIZES = ["XS", "S", "M", "L", "XL", "XXL"];
const SHOE_SIZES = ["7", "8", "9", "10", "11", "12", "13"];

const TAG_POOL = [
  "new-in",
  "bestseller",
  "limited",
  "restocked",
  "sustainable",
  "made-in-portugal",
  "gift",
  "last-chance",
  "staff-pick",
];

const MATERIALS: Record<string, string[]> = {
  apparel: ["organic cotton", "Italian lambswool", "Irish linen", "12oz selvedge denim"],
  footwear: ["full-grain leather", "waxed suede", "vegetable-tanned hide", "organic canvas"],
  electronics: ["anodised aluminium", "recycled polycarbonate", "machined steel", "matte ABS"],
  home: ["glazed stoneware", "seasoned carbon steel", "kiln-dried oak", "stonewashed linen"],
  outdoors: ["ripstop nylon", "recycled 210D shell", "RDS-certified down", "waxed cotton"],
  beauty: ["cold-pressed botanicals", "fermented rice water", "squalane", "sea mineral complex"],
  accessories: ["bridle leather", "18oz waxed canvas", "Japanese acetate", "brushed titanium"],
  stationery: ["120gsm Tomoe River paper", "solid brass", "book cloth", "cotton rag stock"],
};

const USE_CASES = [
  "for the commute and everything after it",
  "built for a decade of Tuesdays",
  "equally at home in a meeting or a muddy car park",
  "for people who buy once and keep it",
  "designed around one honest job",
  "small enough to forget you packed it",
];

function priceFor(category: string): number {
  const bands: Record<string, [number, number]> = {
    apparel: [3500, 24000],
    footwear: [6500, 38000],
    electronics: [4900, 149000],
    home: [1800, 32000],
    outdoors: [2900, 62000],
    beauty: [1200, 11000],
    accessories: [2200, 45000],
    stationery: [600, 14000],
  };
  const [lo, hi] = bands[category] ?? [1000, 20000];
  const raw = between(lo, hi);
  // Land on a believable retail ending: x9.00 / x9.95.
  const rounded = Math.round(raw / 500) * 500;
  return Math.max(lo, rounded) - 5;
}

function buildDescription(name: string, category: string, subcategory: string, brand: string) {
  const material = pick(MATERIALS[category] ?? ["quality materials"]);
  const use = pick(USE_CASES);
  return [
    `The ${name} is ${brand}'s take on the ${subcategory.toLowerCase()} staple — ${use}.`,
    `Made from ${material}, with the kind of construction details that only show up after a year of use: reinforced stress points, a finish that ages instead of wearing out, and no logo bigger than it needs to be.`,
    `We spent eleven months on the prototype and threw away four of them. This is the one that survived.`,
  ].join("\n\n");
}

function generateProducts(): Product[] {
  const products: Product[] = [];
  const usedSlugs = new Set<string>();
  let counter = 1000;

  for (const category of CATEGORIES) {
    const nouns = PRODUCT_NOUNS[category.slug];
    const brands = BRANDS_BY_CATEGORY[category.slug];

    for (const [noun, subcategory] of nouns) {
      // Two colourways/variants of each silhouette keeps the grid feeling full.
      const variants = between(1, 2);
      for (let v = 0; v < variants; v++) {
        const brand = pick(brands);
        const modifier = pick(MODIFIERS);
        const name = `${modifier} ${noun}`;
        let slug = slugify(`${brand}-${name}`);
        while (usedSlugs.has(slug)) slug = `${slug}-${counter}`;
        usedSlugs.add(slug);

        counter += 1;
        const price = priceFor(category.slug);
        const onSale = rand() < 0.28;
        const rating = Math.round((3.5 + rand() * 1.5) * 10) / 10;

        const colorCount = between(2, 4);
        const colors: string[] = [];
        while (colors.length < colorCount) {
          const c = pick(COLOR_POOL);
          if (!colors.includes(c)) colors.push(c);
        }

        const sizes =
          category.slug === "apparel"
            ? CLOTHING_SIZES.slice(0, between(4, 6))
            : category.slug === "footwear"
              ? SHOE_SIZES.slice(0, between(5, 7))
              : [];

        const tagCount = between(1, 3);
        const tags: string[] = [];
        while (tags.length < tagCount) {
          const t = pick(TAG_POOL);
          if (!tags.includes(t)) tags.push(t);
        }

        // Deterministic dates spread over the last ~18 months.
        const daysAgo = between(1, 540);
        const createdAt = new Date(Date.UTC(2026, 7, 14) - daysAgo * 86400000).toISOString();

        products.push({
          id: `prd_${counter}`,
          slug,
          name,
          tagline: `${subcategory} · ${brand}`,
          description: buildDescription(name, category.slug, subcategory, brand),
          category: category.slug,
          subcategory,
          brand,
          price,
          compareAtPrice: onSale ? Math.round((price * (1.18 + rand() * 0.4)) / 100) * 100 - 5 : null,
          sku: `${category.slug.slice(0, 3).toUpperCase()}-${counter}`,
          stock: rand() < 0.08 ? 0 : between(3, 240),
          rating,
          reviewCount: between(4, 1840),
          tags,
          images: [
            `https://picsum.photos/seed/${slug}/900/1125`,
            `https://picsum.photos/seed/${slug}-2/900/1125`,
            `https://picsum.photos/seed/${slug}-3/900/1125`,
          ],
          colors,
          sizes,
          featured: rand() < 0.14,
          status: rand() < 0.05 ? "draft" : "active",
          createdAt,
        });
      }
    }
  }

  return products;
}

/** The immutable seed catalog. Cloned on read by the store so it is never mutated. */
export const SEED_PRODUCTS: Product[] = generateProducts();

export const CATEGORY_BY_SLUG = new Map(CATEGORIES.map((c) => [c.slug, c]));
