import { Link } from "wouter";
import type { Product } from "@workspace/api-zod";
import { formatPrice, getDiscountPercent } from "@/lib/utils";
import { getColorHex, optimizeImageUrl } from "@/lib/fashion";

export function ProductCard({ product }: { product: Product }) {
  const images = Array.isArray(product.images) ? product.images : [];
  const primaryImg = optimizeImageUrl(images[0], 700);
  const secondaryImg = images[1] ? optimizeImageUrl(images[1], 700) : null;
  const discount = getDiscountPercent(product.price, product.originalPrice);
  const colors = Array.isArray(product.colors) ? product.colors : [];
  const isOutOfStock = product.stock <= 0;

  return (
    <Link href={`/products/${product.id}`} className="group block">
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#E2D9C8]">
        <img
          src={primaryImg}
          alt={product.name}
          loading="lazy"
          className={`w-full h-full object-cover object-top transition-all duration-700 ease-out ${
            secondaryImg
              ? "group-hover:opacity-0 group-hover:scale-103"
              : "group-hover:scale-105"
          } ${isOutOfStock ? "opacity-65 grayscale-[30%]" : ""}`}
        />
        {secondaryImg && (
          <img
            src={secondaryImg}
            alt=""
            loading="lazy"
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover object-top opacity-0 scale-105 transition-all duration-700 ease-out group-hover:opacity-100 group-hover:scale-100"
          />
        )}

        {/* Badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5 z-10">
          {isOutOfStock ? (
            <span className="bg-[#252525] text-[#EDE6D8] px-2.5 py-1 text-[10px] uppercase tracking-[0.16em] font-medium">
              Sold Out
            </span>
          ) : (
            <>
              {product.isNew && (
                <span className="bg-[#EDE6D8]/95 text-[#172B22] px-2.5 py-1 text-[10px] uppercase tracking-[0.16em] font-medium border border-[#172B22]/15">
                  New
                </span>
              )}
              {discount && (
                <span className="bg-[#172B22] text-[#EDE6D8] px-2.5 py-1 text-[10px] uppercase tracking-[0.16em] font-medium">
                  −{discount}%
                </span>
              )}
              {!product.isNew && !discount && product.isBestseller && (
                <span className="bg-[#252525]/90 text-[#EDE6D8] px-2.5 py-1 text-[10px] uppercase tracking-[0.16em] font-medium">
                  Bestseller
                </span>
              )}
            </>
          )}
        </div>

        {/* Hover CTA strip */}
        <div className="absolute inset-x-0 bottom-0 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out bg-[#172B22]/95 text-[#EDE6D8] py-3 text-center text-[10px] uppercase tracking-[0.2em] font-medium">
          {isOutOfStock ? "View Details" : "Select Size & Color"}
        </div>
      </div>

      {/* Info */}
      <div className="pt-3.5 pb-1">
        <div className="flex items-center justify-between gap-2 mb-1">
          <span className="text-[10px] uppercase tracking-[0.16em] text-[#5f5a52]">
            {product.category}
          </span>
          {colors.length > 0 && (
            <div className="flex items-center gap-1.5" aria-label={`Available colors: ${colors.join(", ")}`}>
              {colors.slice(0, 4).map((color) => (
                <span
                  key={color}
                  title={color}
                  className="w-2.5 h-2.5 rounded-full border border-[#252525]/25"
                  style={{ backgroundColor: getColorHex(color) }}
                />
              ))}
              {colors.length > 4 && (
                <span className="text-[10px] text-[#5f5a52]">+{colors.length - 4}</span>
              )}
            </div>
          )}
        </div>
        <h3 className="font-serif text-[19px] leading-snug text-[#252525] group-hover:text-[#172B22] transition-colors line-clamp-1">
          {product.name}
        </h3>
        <div className="mt-1 flex items-center gap-2.5">
          <span className="text-sm font-medium text-[#252525]">
            {formatPrice(product.price)}
          </span>
          {product.originalPrice && product.originalPrice > product.price && (
            <span className="text-xs text-[#5f5a52] line-through">
              {formatPrice(product.originalPrice)}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="aspect-[3/4] w-full bg-[#E2D9C8]" />
      <div className="pt-3.5 space-y-2">
        <div className="h-2.5 w-20 bg-[#E2D9C8]" />
        <div className="h-4 w-3/4 bg-[#E2D9C8]" />
        <div className="h-3 w-24 bg-[#E2D9C8]" />
      </div>
    </div>
  );
}
