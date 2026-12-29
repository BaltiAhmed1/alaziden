import { db } from "../src/index.js";
import { productsTable, categoriesTable } from "../src/schema/index.js";
import { eq } from "drizzle-orm";

async function main() {
  console.log("Seeding fashion catalog...");

  const categories = [
    {
      name: "Outerwear",
      description: "Architectural wool coats, tailored blazers, and all-season trenches.",
      imageUrl: "https://images.unsplash.com/photo-1539533018447-63fcce2678e3?w=900&q=85",
    },
    {
      name: "Knitwear",
      description: "Soft merino wool, cashmere layers, and sculpted everyday knits.",
      imageUrl: "/images/editorial-knitwear.jpg",
    },
    {
      name: "Dresses",
      description: "Fluid silhouettes crafted from natural silk, satin, and European linen.",
      imageUrl: "https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=900&q=85",
    },
    {
      name: "Trousers",
      description: "High-waisted pleated tailoring and relaxed wide-leg silhouettes.",
      imageUrl: "/images/editorial-trousers.jpg",
    },
    {
      name: "Shirts & Tops",
      description: "Crisp cotton poplin shirts, structured tops, and timeless tees.",
      imageUrl: "https://images.unsplash.com/photo-1598033129183-c4f50c736f10?w=900&q=85",
    },
    {
      name: "Accessories",
      description: "Minimalist leather goods, scarves, and finishing wardrobe pieces.",
      imageUrl: "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=900&q=85",
    },
  ];

  for (const cat of categories) {
    await db
      .insert(categoriesTable)
      .values(cat)
      .onConflictDoUpdate({
        target: categoriesTable.name,
        set: { description: cat.description, imageUrl: cat.imageUrl },
      });
  }

  const products = [
    {
      name: "Valence Double-Breasted Wool Coat",
      description:
        "Cut from heavyweight Italian brushed wool with structured shoulders, peak lapels, and horn buttons. Fully lined in breathable viscose for effortless winter layering.",
      price: "389.00",
      originalPrice: "459.00",
      images: [
        "https://images.unsplash.com/photo-1539533018447-63fcce2678e3?w=900&q=85",
        "https://images.unsplash.com/photo-1544441893-675973e31985?w=900&q=85",
      ],
      category: "Outerwear",
      collection: "Autumn / Winter Atelier",
      sku: "BB-OUT-001",
      sizes: ["XS", "S", "M", "L", "XL"],
      colors: ["Charcoal", "Forest Green", "Camel"],
      variants: [
        { size: "XS", color: "Charcoal", stock: 3 },
        { size: "S", color: "Charcoal", stock: 5 },
        { size: "M", color: "Charcoal", stock: 6 },
        { size: "L", color: "Charcoal", stock: 4 },
        { size: "XL", color: "Charcoal", stock: 0 },
        { size: "S", color: "Forest Green", stock: 3 },
        { size: "M", color: "Forest Green", stock: 4 },
        { size: "L", color: "Forest Green", stock: 2 },
        { size: "S", color: "Camel", stock: 2 },
        { size: "M", color: "Camel", stock: 3 },
      ],
      stock: 32,
      details: [
        { label: "Composition", value: "80% Virgin Wool, 20% Polyamide" },
        { label: "Lining", value: "100% Viscose Twill" },
        { label: "Fit", value: "Relaxed Tailored — True to size" },
        { label: "Care", value: "Specialist dry clean only" },
      ],
      isNew: true,
      isBestseller: true,
      isFeatured: true,
      published: true,
      condition: "New",
      warranty: "14-day exchange",
    },
    {
      name: "Marais Forest Tailored Blazer",
      description:
        "A refined single-breasted blazer rendered in our signature deep forest green suiting wool. Sculpted waist seam and crisp vented cuffs elevate both denim and tailored trousers.",
      price: "249.00",
      originalPrice: null,
      images: [
        "/images/editorial-forest.jpg",
        "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=900&q=85",
      ],
      category: "Outerwear",
      collection: "Signature Tailoring",
      sku: "BB-OUT-002",
      sizes: ["XS", "S", "M", "L", "XL"],
      colors: ["Forest Green", "Charcoal"],
      variants: [
        { size: "XS", color: "Forest Green", stock: 2 },
        { size: "S", color: "Forest Green", stock: 4 },
        { size: "M", color: "Forest Green", stock: 5 },
        { size: "L", color: "Forest Green", stock: 3 },
        { size: "S", color: "Charcoal", stock: 3 },
        { size: "M", color: "Charcoal", stock: 4 },
      ],
      stock: 21,
      details: [
        { label: "Composition", value: "100% Fine Merino Suiting" },
        { label: "Closure", value: "Natural horn buttons" },
        { label: "Fit", value: "Structured shoulder, straight body" },
        { label: "Care", value: "Dry clean recommended" },
      ],
      isNew: true,
      isBestseller: false,
      isFeatured: true,
      published: true,
      condition: "New",
      warranty: "14-day exchange",
    },
    {
      name: "Sienna Draped Linen Midi Dress",
      description:
        "Effortlessly architectural midi dress cut from washed European linen-silk blend. Subtle waist gathering and fluid side drape create timeless movement from gallery to dinner.",
      price: "215.00",
      originalPrice: "260.00",
      images: [
        "/images/editorial-ivory.jpg",
        "https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=900&q=85",
      ],
      category: "Dresses",
      collection: "Warm Ivory Capsule",
      sku: "BB-DRS-001",
      sizes: ["XS", "S", "M", "L"],
      colors: ["Warm Ivory", "Charcoal"],
      variants: [
        { size: "XS", color: "Warm Ivory", stock: 4 },
        { size: "S", color: "Warm Ivory", stock: 6 },
        { size: "M", color: "Warm Ivory", stock: 5 },
        { size: "L", color: "Warm Ivory", stock: 2 },
        { size: "S", color: "Charcoal", stock: 3 },
        { size: "M", color: "Charcoal", stock: 3 },
      ],
      stock: 23,
      details: [
        { label: "Composition", value: "70% European Linen, 30% Silk" },
        { label: "Length", value: "Midi — 126 cm (size S)" },
        { label: "Fit", value: "Fluid relaxed fit" },
        { label: "Care", value: "Cold gentle wash or dry clean" },
      ],
      isNew: true,
      isBestseller: true,
      isFeatured: true,
      published: true,
      condition: "New",
      warranty: "14-day exchange",
    },
    {
      name: "Solstice Ribbed Cashmere Turtleneck",
      description:
        "Knitted in a dense 7-gauge rib from sustainably combed cashmere. Designed with an enveloping fold-over collar and slightly elongated sleeves for quiet everyday warmth.",
      price: "195.00",
      originalPrice: null,
      images: [
        "/images/editorial-knitwear.jpg",
        "https://images.unsplash.com/photo-1583744946564-b52ac1c389c8?w=900&q=85",
      ],
      category: "Knitwear",
      collection: "Warm Ivory Capsule",
      sku: "BB-KNT-001",
      sizes: ["XS", "S", "M", "L", "XL"],
      colors: ["Warm Ivory", "Charcoal", "Taupe"],
      variants: [
        { size: "XS", color: "Warm Ivory", stock: 3 },
        { size: "S", color: "Warm Ivory", stock: 7 },
        { size: "M", color: "Warm Ivory", stock: 6 },
        { size: "L", color: "Warm Ivory", stock: 4 },
        { size: "M", color: "Charcoal", stock: 5 },
        { size: "L", color: "Charcoal", stock: 3 },
        { size: "XL", color: "Taupe", stock: 2 },
      ],
      stock: 30,
      details: [
        { label: "Composition", value: "100% Grade-A Cashmere" },
        { label: "Weight", value: "Heavyweight 7-gauge knit" },
        { label: "Fit", value: "Easy drape" },
        { label: "Care", value: "Hand wash cold, dry flat" },
      ],
      isNew: false,
      isBestseller: true,
      isFeatured: true,
      published: true,
      condition: "New",
      warranty: "14-day exchange",
    },
    {
      name: "Pleated Atelier Wide-Leg Trousers",
      description:
        "High-waisted double-pleated trousers tailored in fluid wool-crepe. Engineered with an elongated straight leg, concealed hook-and-bar closure, and deep slash pockets.",
      price: "155.00",
      originalPrice: "185.00",
      images: [
        "/images/editorial-trousers.jpg",
      ],
      category: "Trousers",
      collection: "Signature Tailoring",
      sku: "BB-TRS-001",
      sizes: ["XS", "S", "M", "L", "XL"],
      colors: ["Charcoal", "Warm Ivory", "Sand"],
      variants: [
        { size: "XS", color: "Charcoal", stock: 2 },
        { size: "S", color: "Charcoal", stock: 6 },
        { size: "M", color: "Charcoal", stock: 6 },
        { size: "L", color: "Charcoal", stock: 4 },
        { size: "S", color: "Warm Ivory", stock: 3 },
        { size: "M", color: "Warm Ivory", stock: 3 },
        { size: "L", color: "Sand", stock: 2 },
      ],
      stock: 26,
      details: [
        { label: "Composition", value: "54% Virgin Wool, 44% Recycled Polyester, 2% Elastane" },
        { label: "Rise", value: "High waist" },
        { label: "Fit", value: "Wide straight leg" },
        { label: "Care", value: "Dry clean only" },
      ],
      isNew: false,
      isBestseller: true,
      isFeatured: false,
      published: true,
      condition: "New",
      warranty: "14-day exchange",
    },
    {
      name: "Crisp Organic Poplin Overshirt",
      description:
        "Our architectural take on the classic button-down. Cut in dense organic cotton poplin with mother-of-pearl buttons, dropped shoulders, and curved stepped hem.",
      price: "115.00",
      originalPrice: null,
      images: [
        "https://images.unsplash.com/photo-1598033129183-c4f50c736f10?w=900&q=85",
      ],
      category: "Shirts & Tops",
      collection: "Essential Wardrobe",
      sku: "BB-SHT-001",
      sizes: ["XS", "S", "M", "L", "XL", "XXL"],
      colors: ["Warm Ivory", "White", "Forest Green"],
      variants: [
        { size: "XS", color: "Warm Ivory", stock: 4 },
        { size: "S", color: "Warm Ivory", stock: 6 },
        { size: "M", color: "Warm Ivory", stock: 8 },
        { size: "L", color: "Warm Ivory", stock: 5 },
        { size: "XL", color: "Warm Ivory", stock: 3 },
        { size: "XXL", color: "Warm Ivory", stock: 2 },
        { size: "M", color: "Forest Green", stock: 4 },
        { size: "L", color: "Forest Green", stock: 3 },
      ],
      stock: 35,
      details: [
        { label: "Composition", value: "100% GOTS Organic Cotton Poplin" },
        { label: "Buttons", value: "Natural mother-of-pearl" },
        { label: "Fit", value: "Relaxed oversized fit" },
        { label: "Care", value: "Machine wash cold 30°C" },
      ],
      isNew: true,
      isBestseller: false,
      isFeatured: false,
      published: true,
      condition: "New",
      warranty: "14-day exchange",
    },
    {
      name: "Saddle Leather Minimalist Tote",
      description:
        "Hand-finished full-grain vegetable-tanned leather structured for daily essentials. Unlined raw suede interior with interior zip pocket and discreet blind-debossed mark.",
      price: "279.00",
      originalPrice: "320.00",
      images: [
        "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=900&q=85",
      ],
      category: "Accessories",
      collection: "Essential Wardrobe",
      sku: "BB-ACC-001",
      sizes: ["One Size"],
      colors: ["Charcoal", "Espresso", "Forest Green"],
      variants: [
        { size: "One Size", color: "Charcoal", stock: 6 },
        { size: "One Size", color: "Espresso", stock: 4 },
        { size: "One Size", color: "Forest Green", stock: 3 },
      ],
      stock: 13,
      details: [
        { label: "Material", value: "100% Full-Grain Calfskin Leather" },
        { label: "Dimensions", value: "38 × 30 × 14 cm" },
        { label: "Hardware", value: "Brushed antique brass" },
      ],
      isNew: false,
      isBestseller: true,
      isFeatured: true,
      published: true,
      condition: "New",
      warranty: "14-day exchange",
    },
    {
      name: "Merino Crewneck Layering Knit",
      description:
        "Ultra-fine 12-gauge Australian merino crewneck engineered to sit smoothly under tailored blazers or stand alone with understated elegance.",
      price: "129.00",
      originalPrice: null,
      images: [
        "https://images.unsplash.com/photo-1434389677669-e08b4cac3105?w=900&q=85",
      ],
      category: "Knitwear",
      collection: "Essential Wardrobe",
      sku: "BB-KNT-002",
      sizes: ["S", "M", "L", "XL", "XXL"],
      colors: ["Forest Green", "Charcoal", "Warm Ivory"],
      variants: [
        { size: "S", color: "Forest Green", stock: 4 },
        { size: "M", color: "Forest Green", stock: 6 },
        { size: "L", color: "Forest Green", stock: 5 },
        { size: "XL", color: "Forest Green", stock: 2 },
        { size: "M", color: "Charcoal", stock: 5 },
        { size: "L", color: "Warm Ivory", stock: 4 },
        { size: "XXL", color: "Charcoal", stock: 1 },
      ],
      stock: 27,
      details: [
        { label: "Composition", value: "100% Extra-Fine Merino Wool" },
        { label: "Gauge", value: "12-gauge smooth jersey" },
        { label: "Fit", value: "Classic tailored fit" },
      ],
      isNew: true,
      isBestseller: false,
      isFeatured: false,
      published: true,
      condition: "New",
      warranty: "14-day exchange",
    },
  ];

  for (const product of products) {
    const existing = await db
      .select({ id: productsTable.id })
      .from(productsTable)
      .where(eq(productsTable.name, product.name))
      .limit(1);

    if (existing.length === 0) {
      await db.insert(productsTable).values(product);
      console.log(`+ Added ${product.name}`);
    } else {
      await db.update(productsTable).set(product).where(eq(productsTable.name, product.name));
      console.log(`~ Updated ${product.name}`);
    }
  }

  console.log(`Seeded ${categories.length} fashion categories and ${products.length} products.`);
  process.exit(0);
}

main().catch((err) => {
  console.error("Seeding failed:", err);
  process.exit(1);
});
