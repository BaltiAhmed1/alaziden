import { useEffect } from "react";
import { Link } from "wouter";
import { X, Minus, Plus, Trash2, ShoppingBag, ArrowRight } from "lucide-react";
import { useCart } from "@/lib/cart";
import { formatPrice } from "@/lib/utils";
import { getColorHex, optimizeImageUrl } from "@/lib/fashion";

export function CartDrawer() {
  const { items, itemCount, subtotal, isDrawerOpen, closeDrawer, updateQuantity, removeItem } = useCart();

  useEffect(() => {
    if (isDrawerOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isDrawerOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeDrawer();
    };
    if (isDrawerOpen) window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isDrawerOpen, closeDrawer]);

  return (
    <>
      <div
        className={`fixed inset-0 z-50 bg-[#252525]/45 backdrop-blur-[2px] transition-opacity duration-300 ${
          isDrawerOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
        onClick={closeDrawer}
        aria-hidden={!isDrawerOpen}
      />
      <aside
        className={`fixed top-0 right-0 z-50 h-dvh w-full max-w-[440px] bg-[#EDE6D8] border-l border-[#252525]/15 flex flex-col transition-transform duration-300 ease-out ${
          isDrawerOpen ? "translate-x-0" : "translate-x-full"
        }`}
        role="dialog"
        aria-label="Shopping Bag"
        aria-modal="true"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#252525]/12">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-4 w-4 text-[#172B22]" strokeWidth={1.6} />
            <h2 className="font-serif text-2xl text-[#252525]">
              Shopping Bag <span className="text-base text-[#5f5a52] font-sans">({itemCount})</span>
            </h2>
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            className="p-2 text-[#252525]/70 hover:text-[#172B22] transition-colors cursor-pointer"
            aria-label="Close bag"
          >
            <X className="h-5 w-5" strokeWidth={1.5} />
          </button>
        </div>

        {/* Free shipping progress */}
        {items.length > 0 && (
          <div className="px-6 py-3 bg-[#E4DAC7]/70 border-b border-[#252525]/10 text-[11px] uppercase tracking-[0.14em] text-[#252525]/80">
            {subtotal >= 250
              ? "Complimentary delivery unlocked across Tunisia"
              : `Complimentary delivery on orders over 250 DT`}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-16 h-16 border border-[#252525]/15 flex items-center justify-center mb-5 text-[#172B22]/60">
                <ShoppingBag className="h-6 w-6" strokeWidth={1.25} />
              </div>
              <p className="font-serif text-2xl text-[#252525] mb-2">Your bag is empty</p>
              <p className="text-sm text-[#5f5a52] max-w-[260px] mb-8">
                Explore our seasonal edit of tailored essentials and fine knitwear.
              </p>
              <Link
                href="/shop"
                onClick={closeDrawer}
                className="inline-flex items-center gap-2 bg-[#172B22] text-[#EDE6D8] px-7 py-3.5 text-xs uppercase tracking-[0.18em] font-medium hover:bg-[#252525] transition-colors"
              >
                Explore Collection <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-[#252525]/12">
              {items.map((item) => (
                <li key={item.key} className="py-5 first:pt-0 flex gap-4">
                  <Link
                    href={`/products/${item.productId}`}
                    onClick={closeDrawer}
                    className="w-22 h-28 shrink-0 bg-[#E2D9C8] overflow-hidden block"
                  >
                    <img
                      src={optimizeImageUrl(item.image, 320)}
                      alt={item.name}
                      className="w-full h-full object-cover object-top"
                    />
                  </Link>
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={`/products/${item.productId}`}
                          onClick={closeDrawer}
                          className="font-serif text-lg leading-snug text-[#252525] hover:text-[#172B22] line-clamp-2"
                        >
                          {item.name}
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeItem(item.key)}
                          className="text-[#5f5a52] hover:text-[#8a2c24] p-1 shrink-0 transition-colors cursor-pointer"
                          aria-label={`Remove ${item.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                        </button>
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] uppercase tracking-[0.12em] text-[#5f5a52]">
                        {item.size && <span>Size: {item.size}</span>}
                        {item.color && (
                          <span className="inline-flex items-center gap-1.5">
                            <span
                              className="w-2.5 h-2.5 rounded-full border border-[#252525]/25"
                              style={{ backgroundColor: getColorHex(item.color) }}
                            />
                            {item.color}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <div className="inline-flex items-center border border-[#252525]/20 bg-[#F4EFE5]">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.key, item.quantity - 1)}
                          className="w-8 h-8 flex items-center justify-center text-[#252525] hover:bg-[#E2D9C8] transition-colors cursor-pointer"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-8 text-center text-xs font-medium text-[#252525]">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.key, item.quantity + 1)}
                          disabled={item.quantity >= item.stock}
                          className="w-8 h-8 flex items-center justify-center text-[#252525] hover:bg-[#E2D9C8] disabled:opacity-35 transition-colors cursor-pointer"
                          aria-label="Increase quantity"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      <span className="text-sm font-medium text-[#252525]">
                        {formatPrice(item.price * item.quantity)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="px-6 py-5 border-t border-[#252525]/15 bg-[#F4EFE5] space-y-4">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#5f5a52]">
                <span>Shipping</span>
                <span className="uppercase text-[11px] tracking-[0.14em] text-[#172B22] font-medium">
                  Calculated at checkout
                </span>
              </div>
              <div className="flex justify-between text-base font-medium text-[#252525] pt-1">
                <span className="font-serif text-xl">Subtotal</span>
                <span>{formatPrice(subtotal)}</span>
              </div>
            </div>
            <Link
              href="/checkout"
              onClick={closeDrawer}
              className="w-full h-12 bg-[#172B22] text-[#EDE6D8] hover:bg-[#252525] transition-colors flex items-center justify-center gap-2 text-xs uppercase tracking-[0.2em] font-medium"
            >
              Proceed to Checkout <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <p className="text-[11px] text-center text-[#5f5a52] tracking-wide">
              Cash on Delivery available nationwide · 14-day easy exchange
            </p>
          </div>
        )}
      </aside>
    </>
  );
}
