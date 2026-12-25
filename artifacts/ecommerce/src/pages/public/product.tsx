import { useState, useEffect, useMemo } from "react";
import { Link, useLocation, useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import {
  ChevronRight,
  Ruler,
  ShoppingBag,
  Truck,
  ShieldCheck,
  RefreshCw,
  Minus,
  Plus,
  ChevronDown,
  ArrowLeft,
} from "lucide-react";
import { customFetch } from "@workspace/api-client-react";
import type { Product, ProductListResponse, ProductVariant } from "@workspace/api-zod";
import { PublicLayout } from "@/components/layout";
import { ProductCard } from "@/components/product-card";
import { SizeGuideModal } from "@/components/size-guide-modal";
import { useCart } from "@/lib/cart";
import { formatPrice, getDiscountPercent } from "@/lib/utils";
import {
  getColorHex,
  optimizeImageUrl,
  pushRecentlyViewed,
  getRecentlyViewed,
} from "@/lib/fashion";
import { useToast } from "@/hooks/use-toast";

export default function ProductDetail() {
  const { id } = useParams();
  const [, setLocation] = useLocation();
  const productId = parseInt(id || "0", 10);
  const { addItem } = useCart();
  const { toast } = useToast();

  const [activeImg, setActiveImg] = useState(0);
  const [selectedSize, setSelectedSize] = useState<string>("");
  const [selectedColor, setSelectedColor] = useState<string>("");
  const [quantity, setQuantity] = useState(1);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [openAccordion, setOpenAccordion] = useState<string | null>("details");

  const { data: product, isLoading, isError } = useQuery({
    queryKey: ["product", productId],
    queryFn: () => customFetch<Product>(`/api/products/${productId}`),
    enabled: productId > 0,
  });

  // Reset selections when product changes
  useEffect(() => {
    if (!product) return;
    setActiveImg(0);
    setQuantity(1);
    pushRecentlyViewed(product.id);

    const sizes = Array.isArray(product.sizes) ? product.sizes : [];
    const colors = Array.isArray(product.colors) ? product.colors : [];
    const variants: ProductVariant[] = Array.isArray(product.variants) ? product.variants : [];

    // Pick first in-stock variant automatically when possible
    const firstAvailable = variants.find((v) => v.stock > 0);
    if (firstAvailable) {
      setSelectedSize(firstAvailable.size);
      setSelectedColor(firstAvailable.color);
    } else {
      setSelectedSize(sizes[0] || "");
      setSelectedColor(colors[0] || "");
    }
  }, [product?.id]);

  // Related products
  const { data: relatedRes } = useQuery({
    queryKey: ["related-products", product?.category],
    queryFn: () =>
      customFetch<ProductListResponse | Product[]>(
        `/api/products?category=${encodeURIComponent(product!.category)}&limit=8`
      ),
    enabled: Boolean(product?.category),
  });

  const relatedProducts = useMemo(() => {
    const arr = Array.isArray(relatedRes) ? relatedRes : relatedRes?.data || [];
    return arr.filter((p) => p.id !== productId).slice(0, 4);
  }, [relatedRes, productId]);

  // Recently viewed
  const recentIds = useMemo(
    () => getRecentlyViewed().filter((rid) => rid !== productId).slice(0, 4),
    [productId]
  );

  const { data: allCatalog } = useQuery({
    queryKey: ["catalog-for-recent"],
    queryFn: () => customFetch<ProductListResponse | Product[]>("/api/products?limit=48"),
    enabled: recentIds.length > 0,
    staleTime: 60_000,
  });

  const recentlyViewed = useMemo(() => {
    const list = Array.isArray(allCatalog) ? allCatalog : allCatalog?.data || [];
    const map = new Map(list.map((p) => [p.id, p]));
    return recentIds.map((rid) => map.get(rid)).filter((p): p is Product => Boolean(p));
  }, [allCatalog, recentIds]);

  const images = useMemo(() => (Array.isArray(product?.images) ? product.images : []), [product]);
  const sizes = useMemo(() => (Array.isArray(product?.sizes) ? product.sizes : []), [product]);
  const colors = useMemo(() => (Array.isArray(product?.colors) ? product.colors : []), [product]);
  const variants = useMemo<ProductVariant[]>(
    () => (Array.isArray(product?.variants) ? product.variants : []),
    [product]
  );
  const details = useMemo(() => (Array.isArray(product?.details) ? product.details : []), [product]);

  // Compute stock for currently selected variant
  const activeVariantStock = useMemo(() => {
    if (!product) return 0;
    if (variants.length === 0) return product.stock;
    const match = variants.find(
      (v) =>
        v.size.toLowerCase() === selectedSize.toLowerCase() &&
        v.color.toLowerCase() === selectedColor.toLowerCase()
    );
    return match ? match.stock : 0;
  }, [product, variants, selectedSize, selectedColor]);

  const isSizeAvailable = (size: string) => {
    if (variants.length === 0) return (product?.stock ?? 0) > 0;
    const matching = variants.filter((v) => v.size.toLowerCase() === size.toLowerCase());
    if (selectedColor) {
      const exact = matching.find((v) => v.color.toLowerCase() === selectedColor.toLowerCase());
      if (exact) return exact.stock > 0;
    }
    return matching.some((v) => v.stock > 0);
  };

  const isColorAvailable = (color: string) => {
    if (variants.length === 0) return (product?.stock ?? 0) > 0;
    return variants.some((v) => v.color.toLowerCase() === color.toLowerCase() && v.stock > 0);
  };

  const handleSelectColor = (color: string) => {
    setSelectedColor(color);
    setQuantity(1);
    if (variants.length > 0 && selectedSize) {
      const exact = variants.find(
        (v) => v.color.toLowerCase() === color.toLowerCase() && v.size.toLowerCase() === selectedSize.toLowerCase() && v.stock > 0
      );
      if (!exact) {
        const firstForColor = variants.find(
          (v) => v.color.toLowerCase() === color.toLowerCase() && v.stock > 0
        );
        if (firstForColor) setSelectedSize(firstForColor.size);
      }
    }
  };

  const canOrder =
    Boolean(product) &&
    activeVariantStock > 0 &&
    (sizes.length === 0 || Boolean(selectedSize)) &&
    (colors.length === 0 || Boolean(selectedColor));

  const discount = product ? getDiscountPercent(product.price, product.originalPrice) : null;

  const handleAddToCart = (openDrawer = true) => {
    if (!product || !canOrder) {
      toast({
        title: "Unavailable selection",
        description: "Please choose an available size and color.",
        variant: "destructive",
      });
      return;
    }
    addItem(
      {
        id: product.id,
        name: product.name,
        price: product.price,
        stock: activeVariantStock,
        category: product.category,
        collection: product.collection,
        images: product.images,
        size: selectedSize || undefined,
        color: selectedColor || undefined,
      },
      quantity,
      openDrawer
    );
    if (!openDrawer) {
      setLocation("/checkout");
    } else {
      toast({
        title: "Added to bag",
        description: `${product.name}${selectedSize ? ` · ${selectedSize}` : ""}${selectedColor ? ` · ${selectedColor}` : ""}`,
      });
    }
  };

  return (
    <PublicLayout>
      <div className="max-w-[1380px] mx-auto px-4 sm:px-8 py-6 lg:py-10">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-[11px] uppercase tracking-[0.14em] text-[#5f5a52] mb-8 overflow-x-auto no-scrollbar">
          <Link href="/shop" className="inline-flex items-center gap-1.5 hover:text-[#172B22] shrink-0">
            <ArrowLeft className="h-3.5 w-3.5" /> Shop
          </Link>
          {product && (
            <>
              <ChevronRight className="h-3 w-3 shrink-0" />
              <Link
                href={`/shop?category=${encodeURIComponent(product.category)}`}
                className="hover:text-[#172B22] shrink-0"
              >
                {product.category}
              </Link>
              <ChevronRight className="h-3 w-3 shrink-0" />
              <span className="text-[#252525] truncate">{product.name}</span>
            </>
          )}
        </nav>

        {/* Loading */}
        {isLoading && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 animate-pulse">
            <div className="lg:col-span-7 aspect-[3/4] bg-[#E2D9C8]" />
            <div className="lg:col-span-5 space-y-5 pt-4">
              <div className="h-3 w-28 bg-[#E2D9C8]" />
              <div className="h-10 w-3/4 bg-[#E2D9C8]" />
              <div className="h-6 w-32 bg-[#E2D9C8]" />
              <div className="h-24 w-full bg-[#E2D9C8]" />
              <div className="h-12 w-full bg-[#E2D9C8]" />
            </div>
          </div>
        )}

        {/* Error */}
        {isError && (
          <div className="py-24 text-center border border-[#252525]/12 bg-[#F4EFE5]">
            <h1 className="font-serif text-4xl text-[#252525] mb-3">Piece Not Found</h1>
            <p className="text-sm text-[#5f5a52] mb-8">
              This item may have sold out or moved from our current edit.
            </p>
            <Link
              href="/shop"
              className="inline-flex items-center gap-2 bg-[#172B22] text-[#EDE6D8] px-8 py-3.5 text-[11px] uppercase tracking-[0.2em]"
            >
              Return to Shop
            </Link>
          </div>
        )}

        {/* Product Main */}
        {product && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
            {/* LEFT: GALLERY */}
            <div className="lg:col-span-7 flex flex-col-reverse sm:flex-row gap-4">
              {images.length > 1 && (
                <div className="flex sm:flex-col gap-3 overflow-x-auto sm:overflow-visible sm:w-22 shrink-0">
                  {images.map((img, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setActiveImg(i)}
                      className={`w-18 h-24 sm:w-full sm:h-28 shrink-0 overflow-hidden bg-[#E2D9C8] border transition-colors cursor-pointer ${
                        activeImg === i ? "border-[#172B22]" : "border-transparent opacity-70 hover:opacity-100"
                      }`}
                      aria-label={`View image ${i + 1}`}
                    >
                      <img
                        src={optimizeImageUrl(img, 240)}
                        alt=""
                        className="w-full h-full object-cover object-top"
                      />
                    </button>
                  ))}
                </div>
              )}

              <div className="relative flex-1 aspect-[3/4] overflow-hidden bg-[#E2D9C8]">
                <img
                  key={activeImg}
                  src={optimizeImageUrl(images[activeImg], 1200)}
                  alt={product.name}
                  className="w-full h-full object-cover object-top"
                />
                <div className="absolute top-4 left-4 flex flex-col gap-2">
                  {product.isNew && (
                    <span className="bg-[#EDE6D8]/95 text-[#172B22] px-3 py-1 text-[10px] uppercase tracking-[0.18em] font-medium">
                      New Arrival
                    </span>
                  )}
                  {discount && (
                    <span className="bg-[#172B22] text-[#EDE6D8] px-3 py-1 text-[10px] uppercase tracking-[0.18em] font-medium">
                      −{discount}%
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* RIGHT: DETAILS & BUY BOX */}
            <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-6">
              <div className="border-b border-[#252525]/12 pb-6">
                <div className="flex items-center justify-between gap-2 text-[10px] uppercase tracking-[0.22em] text-[#5f5a52] mb-2.5">
                  <span>
                    {product.collection || product.category}
                  </span>
                  {product.sku && <span>SKU: {product.sku}</span>}
                </div>
                <h1 className="font-serif text-4xl sm:text-[42px] leading-[1.08] text-[#252525] mb-4">
                  {product.name}
                </h1>
                <div className="flex items-baseline gap-3">
                  <span className="text-xl font-medium text-[#252525]">
                    {formatPrice(product.price)}
                  </span>
                  {product.originalPrice && product.originalPrice > product.price && (
                    <span className="text-sm text-[#5f5a52] line-through">
                      {formatPrice(product.originalPrice)}
                    </span>
                  )}
                </div>
                {product.description && (
                  <p className="mt-4 text-sm text-[#252525]/80 leading-relaxed">
                    {product.description}
                  </p>
                )}
              </div>

              {/* Color Selector */}
              {colors.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[11px] uppercase tracking-[0.18em] text-[#5f5a52]">
                      Color: <strong className="text-[#252525] font-medium">{selectedColor}</strong>
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2.5">
                    {colors.map((color) => {
                      const available = isColorAvailable(color);
                      const selected = selectedColor.toLowerCase() === color.toLowerCase();
                      return (
                        <button
                          key={color}
                          type="button"
                          onClick={() => handleSelectColor(color)}
                          className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs border transition-colors cursor-pointer ${
                            selected
                              ? "border-[#172B22] bg-[#172B22] text-[#EDE6D8]"
                              : available
                                ? "border-[#252525]/22 bg-[#F4EFE5] text-[#252525] hover:border-[#172B22]"
                                : "border-[#252525]/12 bg-transparent text-[#5f5a52] opacity-50 line-through"
                          }`}
                        >
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-[#252525]/25 shrink-0"
                            style={{ backgroundColor: getColorHex(color) }}
                          />
                          {color}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Size Selector */}
              {sizes.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[11px] uppercase tracking-[0.18em] text-[#5f5a52]">
                      Size: <strong className="text-[#252525] font-medium">{selectedSize || "Select"}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => setSizeGuideOpen(true)}
                      className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-[#172B22] underline underline-offset-4 hover:text-[#252525] cursor-pointer"
                    >
                      <Ruler className="h-3.5 w-3.5" /> Size Guide
                    </button>
                  </div>
                  <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                    {sizes.map((size) => {
                      const available = isSizeAvailable(size);
                      const selected = selectedSize === size;
                      return (
                        <button
                          key={size}
                          type="button"
                          disabled={!available}
                          onClick={() => {
                            setSelectedSize(size);
                            setQuantity(1);
                          }}
                          className={`h-11 text-xs font-medium border transition-colors ${
                            selected
                              ? "bg-[#172B22] text-[#EDE6D8] border-[#172B22] cursor-pointer"
                              : available
                                ? "bg-[#F4EFE5] text-[#252525] border-[#252525]/22 hover:border-[#172B22] cursor-pointer"
                                : "bg-transparent text-[#5f5a52]/55 border-[#252525]/12 line-through cursor-not-allowed"
                          }`}
                          aria-label={`Size ${size}${!available ? " (unavailable)" : ""}`}
                        >
                          {size}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Stock status */}
              <div className="flex items-center gap-2 text-xs">
                {activeVariantStock > 5 ? (
                  <>
                    <span className="w-2 h-2 rounded-full bg-[#172B22]" />
                    <span className="text-[#172B22] font-medium">In Stock — Ready to dispatch</span>
                  </>
                ) : activeVariantStock > 0 ? (
                  <>
                    <span className="w-2 h-2 rounded-full bg-[#8a5a18]" />
                    <span className="text-[#6a4c1b] font-medium">
                      Low Stock — Only {activeVariantStock} left
                    </span>
                  </>
                ) : (
                  <>
                    <span className="w-2 h-2 rounded-full bg-[#8a2c24]" />
                    <span className="text-[#8a2c24] font-medium">
                      Sold out in this combination
                    </span>
                  </>
                )}
              </div>

              {/* Qty & CTAs */}
              <div className="space-y-3 pt-1">
                <div className="flex gap-3">
                  <div className="inline-flex items-center border border-[#252525]/25 bg-[#F4EFE5] h-13">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      disabled={quantity <= 1 || !canOrder}
                      className="w-11 h-full flex items-center justify-center hover:bg-[#E2D9C8] disabled:opacity-35 cursor-pointer"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-10 text-center text-sm font-medium">{quantity}</span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.min(activeVariantStock, q + 1))}
                      disabled={quantity >= activeVariantStock || !canOrder}
                      className="w-11 h-full flex items-center justify-center hover:bg-[#E2D9C8] disabled:opacity-35 cursor-pointer"
                      aria-label="Increase quantity"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={!canOrder}
                    onClick={() => handleAddToCart(true)}
                    className="flex-1 h-13 bg-[#172B22] text-[#EDE6D8] hover:bg-[#252525] disabled:opacity-45 disabled:cursor-not-allowed transition-colors text-[11px] uppercase tracking-[0.2em] font-medium inline-flex items-center justify-center gap-2.5 cursor-pointer"
                  >
                    <ShoppingBag className="h-4 w-4" strokeWidth={1.6} />
                    {canOrder ? "Add to Bag" : "Unavailable"}
                  </button>
                </div>

                {canOrder && (
                  <button
                    type="button"
                    onClick={() => handleAddToCart(false)}
                    className="w-full h-12 border border-[#252525] text-[#252525] hover:bg-[#252525] hover:text-[#EDE6D8] transition-colors text-[11px] uppercase tracking-[0.2em] font-medium cursor-pointer"
                  >
                    Buy Now — Cash on Delivery
                  </button>
                )}
              </div>

              {/* Service info */}
              <div className="border-t border-b border-[#252525]/12 py-4 space-y-2.5 text-xs text-[#252525]/80">
                <div className="flex items-center gap-2.5">
                  <Truck className="h-4 w-4 text-[#172B22]" strokeWidth={1.5} />
                  <span>Fast 24–72h delivery across all Tunisian governorates</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="h-4 w-4 text-[#172B22]" strokeWidth={1.5} />
                  <span>Cash on Delivery — zero upfront payment required</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <RefreshCw className="h-4 w-4 text-[#172B22]" strokeWidth={1.5} />
                  <span>14-day size exchange guarantee</span>
                </div>
              </div>

              {/* Accordions */}
              <div className="divide-y divide-[#252525]/12 border-b border-[#252525]/12">
                <div>
                  <button
                    type="button"
                    onClick={() => setOpenAccordion(openAccordion === "details" ? null : "details")}
                    className="w-full py-4 flex items-center justify-between text-[11px] uppercase tracking-[0.18em] font-medium cursor-pointer"
                  >
                    <span>Composition & Details</span>
                    <ChevronDown
                      className={`h-4 w-4 transition-transform ${openAccordion === "details" ? "rotate-180" : ""}`}
                    />
                  </button>
                  {openAccordion === "details" && (
                    <div className="pb-5 text-sm text-[#252525]/80 space-y-2">
                      {details.length > 0 ? (
                        details.map((d, i) => (
                          <div key={i} className="flex justify-between gap-4 border-b border-[#252525]/8 pb-1.5">
                            <span className="text-[#5f5a52]">{d.label}</span>
                            <span className="font-medium text-right">{d.value}</span>
                          </div>
                        ))
                      ) : (
                        <p className="text-[#5f5a52]">
                          Tailored in small runs with inspected stitching and natural breathable fabrics.
                        </p>
                      )}
                    </div>
                  )}
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => setOpenAccordion(openAccordion === "shipping" ? null : "shipping")}
                    className="w-full py-4 flex items-center justify-between text-[11px] uppercase tracking-[0.18em] font-medium cursor-pointer"
                  >
                    <span>Delivery & Exchanges</span>
                    <ChevronDown
                      className={`h-4 w-4 transition-transform ${openAccordion === "shipping" ? "rotate-180" : ""}`}
                    />
                  </button>
                  {openAccordion === "shipping" && (
                    <p className="pb-5 text-sm text-[#5f5a52] leading-relaxed">
                      Orders are confirmed by our concierge and dispatched within 24 hours. Expect arrival in 1–3 business days anywhere in Tunisia. Unworn pieces with original tags may be exchanged within 14 days.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <section className="mt-20 lg:mt-28 pt-14 border-t border-[#252525]/12">
            <div className="flex items-end justify-between mb-8">
              <div>
                <p className="text-[10px] uppercase tracking-[0.24em] text-[#172B22] font-medium mb-1">
                  Styled With
                </p>
                <h2 className="font-serif text-3xl sm:text-4xl text-[#252525]">
                  You May Also Like
                </h2>
              </div>
              <Link
                href="/shop"
                className="text-[11px] uppercase tracking-[0.18em] underline underline-offset-4 text-[#252525] hover:text-[#172B22]"
              >
                Shop All
              </Link>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-10 sm:gap-x-6">
              {relatedProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}

        {/* Recently Viewed */}
        {recentlyViewed.length > 0 && (
          <section className="mt-16 pt-12 border-t border-[#252525]/12">
            <h2 className="font-serif text-3xl text-[#252525] mb-8">Recently Viewed</h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-10 sm:gap-x-6">
              {recentlyViewed.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}
      </div>

      <SizeGuideModal open={sizeGuideOpen} onClose={() => setSizeGuideOpen(false)} />
    </PublicLayout>
  );
}
