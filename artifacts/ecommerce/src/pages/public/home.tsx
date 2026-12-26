import { useState, useMemo } from "react";
import { Link } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { ArrowRight, Check, Instagram, Loader2, ShieldCheck, Truck, RefreshCw } from "lucide-react";
import { customFetch } from "@workspace/api-client-react";
import type { Category, Product, ProductListResponse } from "@workspace/api-zod";
import { PublicLayout } from "@/components/layout";
import { ProductCard, ProductCardSkeleton } from "@/components/product-card";
import { STORE_INFO, optimizeImageUrl } from "@/lib/fashion";
import { useToast } from "@/hooks/use-toast";

const LOOKBOOK_IMAGES = [
  { src: "/images/editorial-ivory.jpg", alt: "Warm ivory draped linen dress editorial" },
  { src: "/images/editorial-forest.jpg", alt: "Deep forest green tailored wool blazer" },
  { src: "/images/editorial-knitwear.jpg", alt: "Fine ribbed cashmere knitwear" },
  { src: "/images/editorial-trousers.jpg", alt: "Pleated charcoal wool trousers" },
  { src: "https://images.unsplash.com/photo-1539533018447-63fcce2678e3?w=600&q=85", alt: "Tailored winter overcoat" },
          { src: "/images/brand-atelier.jpg", alt: "Protagonist Wardrobe tailoring craft" },
];

export default function Home() {
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  const { data: productsRes, isLoading: productsLoading } = useQuery({
    queryKey: ["home-products"],
    queryFn: () => customFetch<ProductListResponse | Product[]>("/api/products?limit=24&sort=newest"),
    staleTime: 30_000,
  });

  const allProducts = useMemo<Product[]>(() => {
    if (Array.isArray(productsRes)) return productsRes;
    if (productsRes && Array.isArray(productsRes.data)) return productsRes.data;
    return [];
  }, [productsRes]);

  const newArrivals = useMemo(() => {
    const flagged = allProducts.filter((p) => p.isNew);
    return (flagged.length > 0 ? flagged : allProducts).slice(0, 4);
  }, [allProducts]);

  const bestSellers = useMemo(() => {
    const flagged = allProducts.filter((p) => p.isBestseller);
    return (flagged.length > 0 ? flagged : allProducts).slice(0, 4);
  }, [allProducts]);

  const { data: categoriesRaw } = useQuery({
    queryKey: ["public-categories"],
    queryFn: () => customFetch<Category[]>("/api/categories"),
    staleTime: 60_000,
  });

  const categories = useMemo<Category[]>(() => {
    return Array.isArray(categoriesRaw) ? categoriesRaw : [];
  }, [categoriesRaw]);

  const newsletterMutation = useMutation({
    mutationFn: (payload: { email: string }) =>
      customFetch<{ ok: boolean }>("/api/newsletter", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      setSubscribed(true);
      setEmail("");
      toast({
        title: "Welcome to Protagonist",
        description: "You are now subscribed to seasonal releases and private previews.",
      });
    },
    onError: (err: any) => {
      toast({
        title: "Subscription failed",
        description: err?.data?.error || "Please enter a valid email address.",
        variant: "destructive",
      });
    },
  });

  const handleNewsletter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    newsletterMutation.mutate({ email: email.trim() });
  };

  return (
    <PublicLayout>
      {/* ═══ 1. FULL-BLEED EDITORIAL HERO ═══ */}
      <section className="relative w-full min-h-[76vh] lg:min-h-[84vh] flex items-end lg:items-center overflow-hidden bg-[#252525]">
        <img
          src="/images/hero-atelier.jpg"
          alt="Protagonist Wardrobe Autumn Winter Collection"
          className="absolute inset-0 w-full h-full object-cover object-[74%_20%] lg:object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#252525]/80 via-[#252525]/30 to-[#252525]/10 lg:bg-gradient-to-r lg:from-[#252525]/72 lg:via-[#252525]/28 lg:to-transparent" />

        <div className="relative z-10 max-w-[1380px] mx-auto w-full px-6 sm:px-10 py-14 lg:py-24">
          <div className="max-w-xl text-[#EDE6D8]">
            <p className="text-[11px] uppercase tracking-[0.28em] text-[#EDE6D8]/85 mb-5">
              Handpicked Second-Hand Collection
            </p>
            <h1 className="font-serif text-5xl sm:text-6xl lg:text-7xl leading-[1.03] font-normal tracking-[-0.015em] mb-6">
              Wear your style.
              <br />
              <em>Find your story.</em>
            </h1>
            <p className="text-sm sm:text-base text-[#EDE6D8]/82 leading-relaxed max-w-md mb-9 font-light">
              Discover carefully selected second-hand clothing and caps from internationally recognized brands. Quality pieces, distinctive styles, and great value.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <Link
                href="/shop"
                className="inline-flex items-center gap-3 bg-[#172B22] text-[#EDE6D8] border border-[#EDE6D8]/20 px-8 py-4 text-[11px] uppercase tracking-[0.2em] font-medium hover:bg-[#EDE6D8] hover:text-[#252525] transition-all duration-300"
              >
                Shop Collection <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/shop?new=true"
                className="inline-flex items-center gap-2 border border-[#EDE6D8]/45 text-[#EDE6D8] px-7 py-4 text-[11px] uppercase tracking-[0.2em] font-medium hover:bg-[#EDE6D8]/12 transition-colors"
              >
                Explore New Arrivals
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ═══ 2. SERVICE PROMISES ═══ */}
      <section className="border-b border-[#252525]/12 bg-[#F4EFE5]">
        <div className="max-w-[1380px] mx-auto px-6 sm:px-10 py-6 grid grid-cols-1 sm:grid-cols-3 gap-6 text-center sm:text-left">
          <div className="flex items-center justify-center sm:justify-start gap-3.5">
            <Truck className="h-4 w-4 text-[#172B22] shrink-0" strokeWidth={1.5} />
            <div>
              <p className="text-[11px] uppercase tracking-[0.18em] font-medium text-[#252525]">
                Nationwide Delivery
              </p>
              <p className="text-xs text-[#5f5a52]">24–72h across all 24 governorates</p>
            </div>
          </div>
          <div className="flex items-center justify-center sm:justify-start gap-3.5">
            <ShieldCheck className="h-4 w-4 text-[#172B22] shrink-0" strokeWidth={1.5} />
            <div>
              <p className="text-[11px] uppercase tracking-[0.18em] font-medium text-[#252525]">
                Cash on Delivery
              </p>
              <p className="text-xs text-[#5f5a52]">Inspect your garment upon arrival</p>
            </div>
          </div>
          <div className="flex items-center justify-center sm:justify-start gap-3.5">
            <RefreshCw className="h-4 w-4 text-[#172B22] shrink-0" strokeWidth={1.5} />
            <div>
              <p className="text-[11px] uppercase tracking-[0.18em] font-medium text-[#252525]">
                14-Day Exchange
              </p>
              <p className="text-xs text-[#5f5a52]">Effortless size & style exchanges</p>
            </div>
          </div>
        </div>
      </section>

      {/* ═══ 3. FEATURED COLLECTIONS DIPTYCH ═══ */}
      <section className="max-w-[1380px] mx-auto px-6 sm:px-10 py-16 lg:py-24">
        <div className="flex items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-[10px] uppercase tracking-[0.24em] text-[#172B22] font-medium mb-2">
              Curated Edits
            </p>
            <h2 className="font-serif text-3xl sm:text-5xl text-[#252525]">
              Featured Collections
            </h2>
          </div>
          <Link
            href="/shop"
            className="hidden sm:inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-[#252525] border-b border-[#252525]/40 pb-1 hover:text-[#172B22] hover:border-[#172B22] transition-colors"
          >
            View All <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
          <Link
            href="/shop?category=Trousers"
            className="group relative aspect-[4/5] overflow-hidden bg-[#172B22] block"
          >
            <img
              src="/images/editorial-trousers.jpg"
              alt="Workwear & Denim second-hand trousers"
              loading="lazy"
              className="w-full h-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#172B22]/80 via-[#172B22]/15 to-transparent" />
            <div className="absolute bottom-8 left-8 right-8 text-[#EDE6D8]">
              <p className="text-[10px] uppercase tracking-[0.24em] text-[#EDE6D8]/80 mb-2">
                Collection 01
              </p>
              <h3 className="font-serif text-3xl sm:text-4xl mb-3">Workwear &amp; Denim</h3>
              <p className="text-xs text-[#EDE6D8]/70 mb-4 leading-relaxed">
                Second-hand trousers from international brands — classic denim to workwear essentials.
              </p>
              <span className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] border-b border-[#EDE6D8]/60 pb-1 group-hover:gap-3 transition-all">
                Explore Trousers <ArrowRight className="h-3 w-3" />
              </span>
            </div>
          </Link>

          <Link
            href="/shop?category=Sweatshirts"
            className="group relative aspect-[4/5] overflow-hidden bg-[#252525] block"
          >
            <img
              src="/images/editorial-knitwear.jpg"
              alt="Sweatshirts & hoodies collection"
              loading="lazy"
              className="w-full h-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#252525]/75 via-[#252525]/15 to-transparent" />
            <div className="absolute bottom-8 left-8 right-8 text-[#EDE6D8]">
              <p className="text-[10px] uppercase tracking-[0.24em] text-[#EDE6D8]/80 mb-2">
                Collection 02
              </p>
              <h3 className="font-serif text-3xl sm:text-4xl mb-3">Sweatshirts &amp; Hoodies</h3>
              <p className="text-xs text-[#EDE6D8]/70 mb-4 leading-relaxed">
                Graphic sweatshirts, classic hoodies, and distinctive designs from recognized brands.
              </p>
              <span className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] border-b border-[#EDE6D8]/60 pb-1 group-hover:gap-3 transition-all">
                Explore Sweatshirts <ArrowRight className="h-3 w-3" />
              </span>
            </div>
          </Link>

          <Link
            href="/shop?category=Caps"
            className="group relative aspect-[4/5] overflow-hidden bg-[#EDE6D8] block"
          >
            <img
              src="/images/editorial-ivory.jpg"
              alt="Caps collection"
              loading="lazy"
              className="w-full h-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#EDE6D8]/80 via-[#EDE6D8]/15 to-transparent" />
            <div className="absolute bottom-8 left-8 right-8 text-[#252525]">
              <p className="text-[10px] uppercase tracking-[0.24em] text-[#252525]/70 mb-2">
                Collection 03
              </p>
              <h3 className="font-serif text-3xl sm:text-4xl mb-3">Caps Collection</h3>
              <p className="text-xs text-[#252525]/70 mb-4 leading-relaxed">
                A selection of caps from well-known brands — different designs and everyday essentials.
              </p>
              <span className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] border-b border-[#252525]/60 pb-1 group-hover:gap-3 transition-all">
                Shop Caps <ArrowRight className="h-3 w-3" />
              </span>
            </div>
          </Link>
        </div>
      </section>

      {/* ═══ 4. NEW ARRIVALS ═══ */}
      <section className="border-t border-[#252525]/10 bg-[#F4EFE5]">
        <div className="max-w-[1380px] mx-auto px-6 sm:px-10 py-16 lg:py-24">
          <div className="flex items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-[10px] uppercase tracking-[0.24em] text-[#172B22] font-medium mb-2">
                Latest Arrivals
              </p>
              <h2 className="font-serif text-3xl sm:text-5xl text-[#252525]">
                New Finds. Fresh Styles.
              </h2>
            </div>
            <Link
              href="/shop?new=true"
              className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-[#252525] border-b border-[#252525]/40 pb-1 hover:text-[#172B22] hover:border-[#172B22] transition-colors shrink-0"
            >
              Shop New <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-10 sm:gap-x-6">
            {productsLoading
              ? Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />)
              : newArrivals.length > 0
                ? newArrivals.map((p) => <ProductCard key={p.id} product={p} />)
                : (
                  <div className="col-span-full py-12 text-center border border-[#252525]/12 bg-[#EDE6D8]">
                    <p className="font-serif text-2xl text-[#252525] mb-2">New season pieces arriving soon</p>
                    <p className="text-sm text-[#5f5a52]">Check back shortly or subscribe below for early access.</p>
                  </div>
                )}
          </div>
        </div>
      </section>

      {/* ═══ 5. PROMOTIONAL EDITORIAL BANNER ═══ */}
      <section className="bg-[#172B22] text-[#EDE6D8]">
        <div className="max-w-[1380px] mx-auto px-6 sm:px-10 py-16 lg:py-20 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div className="max-w-xl">
            <p className="text-[10px] uppercase tracking-[0.26em] text-[#EDE6D8]/70 mb-3">
              Seasonal Privilege
            </p>
            <h2 className="font-serif text-4xl sm:text-5xl leading-tight mb-4">
              Complimentary delivery on orders over 250 DT.
            </h2>
            <p className="text-sm text-[#EDE6D8]/75 leading-relaxed">
              Every piece arrives carefully pressed in tissue within our signature minimalist packaging. Pay conveniently in cash when your order reaches your door.
            </p>
          </div>
          <Link
            href="/shop"
            className="inline-flex items-center gap-3 bg-[#EDE6D8] text-[#172B22] px-9 py-4 text-[11px] uppercase tracking-[0.2em] font-medium hover:bg-[#F4EFE5] transition-colors shrink-0"
          >
            Discover the Edit <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>

      {/* ═══ 6. SHOP BY CATEGORY ═══ */}
      {categories.length > 0 && (
        <section className="max-w-[1380px] mx-auto px-6 sm:px-10 py-16 lg:py-24">
          <div className="text-center max-w-lg mx-auto mb-12">
            <p className="text-[10px] uppercase tracking-[0.24em] text-[#172B22] font-medium mb-2">
              Wardrobe Architecture
            </p>
            <h2 className="font-serif text-3xl sm:text-5xl text-[#252525]">
              Shop by Category
            </h2>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 sm:gap-6">
            {categories.slice(0, 6).map((cat) => (
              <Link
                key={cat.id}
                href={`/shop?category=${encodeURIComponent(cat.name)}`}
                className="group block border border-[#252525]/12 bg-[#F4EFE5] hover:border-[#172B22]/40 transition-colors"
              >
                <div className="aspect-[4/3] overflow-hidden bg-[#E2D9C8]">
                  <img
                    src={optimizeImageUrl(cat.imageUrl, 700)}
                    alt={cat.name}
                    loading="lazy"
                    className="w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                </div>
                <div className="p-4 sm:p-5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-serif text-xl sm:text-2xl text-[#252525] truncate">
                      {cat.name}
                    </h3>
                    {cat.description && (
                      <p className="text-xs text-[#5f5a52] line-clamp-1 mt-0.5 hidden sm:block">
                        {cat.description}
                      </p>
                    )}
                  </div>
                  <ArrowRight className="h-4 w-4 text-[#172B22] shrink-0 transition-transform group-hover:translate-x-1" strokeWidth={1.5} />
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ═══ 7. BEST SELLERS ═══ */}
      {bestSellers.length > 0 && (
        <section className="border-t border-[#252525]/10 max-w-[1380px] mx-auto px-6 sm:px-10 py-16 lg:py-24">
          <div className="flex items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-[10px] uppercase tracking-[0.24em] text-[#172B22] font-medium mb-2">
                Most Coveted
              </p>
              <h2 className="font-serif text-3xl sm:text-5xl text-[#252525]">
                Best Sellers
              </h2>
            </div>
            <Link
              href="/shop?bestseller=true"
              className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-[#252525] border-b border-[#252525]/40 pb-1 hover:text-[#172B22] hover:border-[#172B22] transition-colors shrink-0"
            >
              View All <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-10 sm:gap-x-6">
            {bestSellers.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* ═══ 8. ABOUT US ═══ */}
      <section id="brand-story" className="bg-[#252525] text-[#EDE6D8]">
        <div className="max-w-[1380px] mx-auto grid grid-cols-1 lg:grid-cols-2">
          <div className="aspect-[4/3] lg:aspect-auto lg:min-h-[540px] overflow-hidden bg-[#172B22]">
            <img
              src="/images/brand-atelier.jpg"
              alt="Protagonist Wardrobe selection of second-hand pieces"
              loading="lazy"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="px-6 sm:px-12 lg:px-20 py-16 lg:py-24 flex flex-col justify-center">
            <p className="text-[10px] uppercase tracking-[0.26em] text-[#EDE6D8]/60 mb-4">
              About Us
            </p>
            <h2 className="font-serif text-4xl sm:text-5xl leading-[1.1] mb-6">
              More than just clothing.
            </h2>
            <p className="text-sm sm:text-[15px] text-[#EDE6D8]/78 leading-relaxed mb-5 max-w-lg">
              At Protagonist, style is about individuality, quality, and finding pieces that stand out. We offer a carefully selected collection of second-hand clothing and accessories from international brands, bringing together different styles and unique finds.
            </p>
            <p className="text-sm sm:text-[15px] text-[#EDE6D8]/70 leading-relaxed mb-9 max-w-lg">
              Every piece is selected with attention to its quality, condition, and character.
            </p>
            <Link
              href="/shop"
              className="inline-flex items-center gap-3 self-start bg-[#EDE6D8] text-[#172B22] px-8 py-4 text-[11px] uppercase tracking-[0.2em] font-medium hover:bg-[#F4EFE5] transition-colors"
            >
              A new way to discover great style <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* ═══ 8b. OUR SELECTION ═══ */}
      <section className="border-b border-[#252525]/10 bg-[#F4EFE5]">
        <div className="max-w-[1380px] mx-auto px-6 sm:px-10 py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
            <div>
              <p className="text-[10px] uppercase tracking-[0.24em] text-[#172B22] font-medium mb-3">
                Our Selection
              </p>
              <h2 className="font-serif text-4xl sm:text-5xl text-[#252525] leading-[1.05]">
                Quality comes first.
              </h2>
            </div>
            <p className="text-sm sm:text-[15px] text-[#5f5a52] leading-relaxed">
              We believe second-hand deserves a closer look. Our pieces are carefully selected and checked to ensure good condition, quality, and everyday wearability — from timeless classics to distinctive streetwear, every selection has something worth discovering.
            </p>
          </div>
        </div>
      </section>

      {/* ═══ 8c. WHY PROTAGONIST ═══ */}
      <section className="max-w-[1380px] mx-auto px-6 sm:px-10 py-16 lg:py-24">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <p className="text-[10px] uppercase tracking-[0.24em] text-[#172B22] font-medium mb-3">
            Why Protagonist
          </p>
          <h2 className="font-serif text-4xl sm:text-5xl text-[#252525]">
            The Protagonist Difference
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="border border-[#252525]/12 bg-[#F4EFE5] p-8">
            <p className="font-serif text-2xl text-[#172B22] mb-3">Carefully selected</p>
            <p className="text-sm text-[#5f5a52] leading-relaxed">
              Every piece is chosen with attention to quality and condition.
            </p>
          </div>
          <div className="border border-[#252525]/12 bg-[#F4EFE5] p-8">
            <p className="font-serif text-2xl text-[#172B22] mb-3">International brands</p>
            <p className="text-sm text-[#5f5a52] leading-relaxed">
              Discover clothing and accessories from recognized brands around the world.
            </p>
          </div>
          <div className="border border-[#252525]/12 bg-[#F4EFE5] p-8">
            <p className="font-serif text-2xl text-[#172B22] mb-3">Accessible prices</p>
            <p className="text-sm text-[#5f5a52] leading-relaxed">
              Find quality second-hand pieces at prices that make sense.
            </p>
          </div>
        </div>
      </section>

      {/* ═══ 8d. DELIVERY & PAYMENT ═══ */}
      <section id="delivery" className="bg-[#172B22] text-[#EDE6D8]">
        <div className="max-w-[1380px] mx-auto px-6 sm:px-10 py-16 lg:py-20 grid grid-cols-1 lg:grid-cols-2 gap-12">
          <div>
            <p className="text-[10px] uppercase tracking-[0.26em] text-[#EDE6D8]/60 mb-3">
              Delivery &amp; Payment
            </p>
            <h2 className="font-serif text-4xl sm:text-5xl leading-tight mb-4">
              Your order, your way.
            </h2>
            <p className="text-sm text-[#EDE6D8]/75 leading-relaxed max-w-md">
              Shopping with Protagonist is simple and convenient.
            </p>
          </div>
          <ul className="space-y-4 text-sm text-[#EDE6D8]/85">
            <li className="flex gap-3 items-start"><span className="text-[#EDE6D8]/50 mt-0.5">•</span> Delivery available across Tunisia.</li>
            <li className="flex gap-3 items-start"><span className="text-[#EDE6D8]/50 mt-0.5">•</span> Cash on Delivery available.</li>
            <li className="flex gap-3 items-start"><span className="text-[#EDE6D8]/50 mt-0.5">•</span> Orders carefully prepared.</li>
            <li className="flex gap-3 items-start"><span className="text-[#EDE6D8]/50 mt-0.5">•</span> Free delivery on orders over 250 DT.</li>
          </ul>
        </div>
      </section>

      {/* ═══ 9. SOCIAL / LOOKBOOK GRID ═══ */}
      <section className="max-w-[1380px] mx-auto px-6 sm:px-10 py-16 lg:py-24">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-[10px] uppercase tracking-[0.24em] text-[#172B22] font-medium mb-2">
              Stay in the Loop
            </p>
            <h2 className="font-serif text-3xl sm:text-5xl text-[#252525]">
              {STORE_INFO.instagramHandle}
            </h2>
          </div>
          <a
            href={STORE_INFO.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-[#252525] border-b border-[#252525]/40 pb-1 hover:text-[#172B22] hover:border-[#172B22] transition-colors w-fit"
          >
            <Instagram className="h-3.5 w-3.5" /> Follow @protagonist.tun
          </a>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {LOOKBOOK_IMAGES.map((item, idx) => (
            <a
              key={idx}
              href={STORE_INFO.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group relative aspect-square overflow-hidden bg-[#E2D9C8] block"
            >
              <img
                src={item.src}
                alt={item.alt}
                loading="lazy"
                className="w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-108"
              />
              <div className="absolute inset-0 bg-[#172B22]/0 group-hover:bg-[#172B22]/35 transition-colors flex items-center justify-center">
                <Instagram className="h-5 w-5 text-[#EDE6D8] opacity-0 group-hover:opacity-100 transition-opacity" strokeWidth={1.5} />
              </div>
            </a>
          ))}
        </div>
      </section>

      {/* ═══ 10. NEWSLETTER ═══ */}
      <section className="border-t border-[#252525]/12 bg-[#F4EFE5]">
        <div className="max-w-2xl mx-auto px-6 py-16 lg:py-24 text-center">
          <p className="text-[10px] uppercase tracking-[0.26em] text-[#172B22] font-medium mb-3">
            Private Dispatch
          </p>
          <h2 className="font-serif text-4xl sm:text-5xl text-[#252525] mb-4">
            Join the Protagonist List
          </h2>
          <p className="text-sm text-[#5f5a52] leading-relaxed mb-8 max-w-md mx-auto">
            Receive early invitations to capsule drops, restocks, and seasonal notes — never more than twice a month.
          </p>

          {subscribed ? (
            <div className="inline-flex items-center gap-2.5 bg-[#172B22] text-[#EDE6D8] px-7 py-4 text-xs uppercase tracking-[0.18em]">
              <Check className="h-4 w-4" /> Thank you for subscribing
            </div>
          ) : (
            <form onSubmit={handleNewsletter} className="flex flex-col sm:flex-row gap-3 max-w-lg mx-auto">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Your email address"
                aria-label="Email address"
                className="flex-1 h-12 px-4 bg-[#EDE6D8] border border-[#252525]/25 focus:border-[#172B22] text-sm text-[#252525] placeholder:text-[#5f5a52]/70 focus:outline-none"
              />
              <button
                type="submit"
                disabled={newsletterMutation.isPending}
                className="h-12 px-8 bg-[#172B22] text-[#EDE6D8] text-[11px] uppercase tracking-[0.2em] font-medium hover:bg-[#252525] transition-colors disabled:opacity-60 inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                {newsletterMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Subscribe
              </button>
            </form>
          )}
        </div>
      </section>
    </PublicLayout>
  );
}
