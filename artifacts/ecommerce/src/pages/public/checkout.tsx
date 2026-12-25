import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useParams } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { ArrowLeft, Banknote, Loader2, Minus, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { customFetch } from "@workspace/api-client-react";
import type { Order, Product } from "@workspace/api-zod";
import { PublicLayout } from "@/components/layout";
import { useCart } from "@/lib/cart";
import { useToast } from "@/hooks/use-toast";
import { formatPrice } from "@/lib/utils";
import { TUNISIA_GOVERNORATES, getColorHex, optimizeImageUrl } from "@/lib/fashion";

export default function Checkout() {
  const { productId: routeProductId } = useParams();
  const parsedRouteId = parseInt(routeProductId || "0", 10);
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { items, subtotal, addItem, updateQuantity, removeItem, clearCart } = useCart();
  const [seededFromRoute, setSeededFromRoute] = useState(false);

  useEffect(() => {
    if (!parsedRouteId || seededFromRoute) return;
    customFetch<Product>(`/api/products/${parsedRouteId}`)
      .then((prod) => {
        if (!prod) return;
        const firstVariant = prod.variants?.find((v) => v.stock > 0);
        addItem({
          id: prod.id,
          name: prod.name,
          price: prod.price,
          stock: firstVariant?.stock ?? prod.stock,
          category: prod.category,
          collection: prod.collection,
          images: prod.images,
          size: firstVariant?.size ?? prod.sizes?.[0],
          color: firstVariant?.color ?? prod.colors?.[0],
        });
        setSeededFromRoute(true);
      })
      .catch(() => {});
  }, [parsedRouteId, seededFromRoute, addItem]);

  const governorates = Object.keys(TUNISIA_GOVERNORATES);

  const [formData, setFormData] = useState({
    customerName: "",
    phone: "",
    governorate: "Tunis",
    city: TUNISIA_GOVERNORATES.Tunis[0],
    address: "",
    deliveryNotes: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const availableCities = useMemo(
    () => TUNISIA_GOVERNORATES[formData.governorate] || [],
    [formData.governorate]
  );

  const createOrderMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      customFetch<Order>("/api/orders", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: (order) => {
      clearCart();
      toast({
        title: "Order Confirmed",
        description: `Reference #${order.id} has been received.`,
      });
      setLocation(`/order-confirmation/${order.id}`);
    },
    onError: (err: any) => {
      const msg = err?.data?.error || err?.message || "Unable to submit order. Please try again.";
      toast({ title: "Order Error", description: msg, variant: "destructive" });
    },
  });

  const handleField = (name: string, value: string) => {
    setFormData((prev) => {
      if (name === "governorate") {
        return { ...prev, governorate: value, city: TUNISIA_GOVERNORATES[value]?.[0] || "" };
      }
      return { ...prev, [name]: value };
    });
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const validate = () => {
    const next: Record<string, string> = {};
    if (formData.customerName.trim().length < 2) next.customerName = "Full name is required.";
    const cleanPhone = formData.phone.replace(/[\s\-()]/g, "");
    if (!/^\+?\d{8,15}$/.test(cleanPhone)) {
      next.phone = "Enter a valid phone number (8 digits for Tunisia).";
    }
    if (!formData.governorate) next.governorate = "Please select your governorate.";
    if (!formData.city) next.city = "Please select your city.";
    if (formData.address.trim().length < 4) next.address = "Please enter your delivery address.";
    if (items.length === 0) next.cart = "Your shopping bag is empty.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    createOrderMutation.mutate({
      customerName: formData.customerName.trim(),
      phone: formData.phone.replace(/[\s\-()]/g, ""),
      governorate: formData.governorate,
      city: formData.city,
      address: formData.address.trim(),
      deliveryNotes: formData.deliveryNotes.trim() || undefined,
      paymentMethod: "cod",
      items: items.map((item) => ({
        productId: item.productId,
        quantity: item.quantity,
        size: item.size,
        color: item.color,
      })),
    });
  };

  const inputCls = (hasErr?: string) =>
    `w-full h-12 px-4 bg-[#EDE6D8] border text-sm text-[#252525] placeholder:text-[#5f5a52]/65 focus:outline-none focus:border-[#172B22] transition-colors ${
      hasErr ? "border-[#8a2c24]" : "border-[#252525]/22"
    }`;

  return (
    <PublicLayout>
      <div className="max-w-[1260px] mx-auto px-4 sm:px-8 py-8 lg:py-14">
        <Link
          href="/shop"
          className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-[#5f5a52] hover:text-[#172B22] mb-8"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Continue Shopping
        </Link>

        <div className="mb-10">
          <p className="text-[10px] uppercase tracking-[0.24em] text-[#172B22] font-medium mb-2">
            Express Checkout · No Account Required
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl text-[#252525]">
            Complete Your Order
          </h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* FORM */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-7 bg-[#F4EFE5] border border-[#252525]/14 p-6 sm:p-9 space-y-6"
          >
            <h2 className="font-serif text-2xl text-[#252525] border-b border-[#252525]/12 pb-3">
              Delivery Information
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label htmlFor="customerName" className="block text-[10px] uppercase tracking-[0.18em] text-[#5f5a52] mb-2">
                  Full Name *
                </label>
                <input
                  id="customerName"
                  type="text"
                  value={formData.customerName}
                  onChange={(e) => handleField("customerName", e.target.value)}
                  placeholder="e.g. Amine Ben Ali"
                  className={inputCls(errors.customerName)}
                />
                {errors.customerName && <p className="mt-1.5 text-xs text-[#8a2c24]">{errors.customerName}</p>}
              </div>

              <div>
                <label htmlFor="phone" className="block text-[10px] uppercase tracking-[0.18em] text-[#5f5a52] mb-2">
                  Phone Number *
                </label>
                <input
                  id="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => handleField("phone", e.target.value)}
                  placeholder="e.g. 25 162 071"
                  className={inputCls(errors.phone)}
                />
                {errors.phone && <p className="mt-1.5 text-xs text-[#8a2c24]">{errors.phone}</p>}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label htmlFor="governorate" className="block text-[10px] uppercase tracking-[0.18em] text-[#5f5a52] mb-2">
                  Governorate *
                </label>
                <select
                  id="governorate"
                  value={formData.governorate}
                  onChange={(e) => handleField("governorate", e.target.value)}
                  className={inputCls(errors.governorate)}
                >
                  {governorates.map((gov) => (
                    <option key={gov} value={gov}>
                      {gov}
                    </option>
                  ))}
                </select>
                {errors.governorate && <p className="mt-1.5 text-xs text-[#8a2c24]">{errors.governorate}</p>}
              </div>

              <div>
                <label htmlFor="city" className="block text-[10px] uppercase tracking-[0.18em] text-[#5f5a52] mb-2">
                  City / Delegation *
                </label>
                <select
                  id="city"
                  value={formData.city}
                  onChange={(e) => handleField("city", e.target.value)}
                  className={inputCls(errors.city)}
                >
                  {availableCities.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                {errors.city && <p className="mt-1.5 text-xs text-[#8a2c24]">{errors.city}</p>}
              </div>
            </div>

            <div>
              <label htmlFor="address" className="block text-[10px] uppercase tracking-[0.18em] text-[#5f5a52] mb-2">
                Street Address *
              </label>
              <textarea
                id="address"
                rows={3}
                value={formData.address}
                onChange={(e) => handleField("address", e.target.value)}
                placeholder="Street name, building, apartment number…"
                className={`w-full p-4 bg-[#EDE6D8] border text-sm text-[#252525] placeholder:text-[#5f5a52]/65 focus:outline-none focus:border-[#172B22] resize-none ${
                  errors.address ? "border-[#8a2c24]" : "border-[#252525]/22"
                }`}
              />
              {errors.address && <p className="mt-1.5 text-xs text-[#8a2c24]">{errors.address}</p>}
            </div>

            <div>
              <label htmlFor="deliveryNotes" className="block text-[10px] uppercase tracking-[0.18em] text-[#5f5a52] mb-2">
                Delivery Instructions (Optional)
              </label>
              <input
                id="deliveryNotes"
                type="text"
                value={formData.deliveryNotes}
                onChange={(e) => handleField("deliveryNotes", e.target.value)}
                placeholder="Preferred delivery window, landmark, gate code…"
                className={inputCls()}
              />
            </div>

            {/* Payment Method */}
            <div className="pt-2">
              <h2 className="font-serif text-2xl text-[#252525] border-b border-[#252525]/12 pb-3 mb-4">
                Payment Method
              </h2>
              <div className="flex items-start gap-3.5 p-4 bg-[#172B22]/8 border border-[#172B22]/30">
                <Banknote className="h-5 w-5 text-[#172B22] shrink-0 mt-0.5" strokeWidth={1.6} />
                <div>
                  <p className="text-sm font-medium text-[#172B22]">Cash on Delivery (COD)</p>
                  <p className="text-xs text-[#5f5a52] mt-0.5">
                    Pay in cash directly to the courier when your order arrives. No card required.
                  </p>
                </div>
              </div>
            </div>

            {errors.cart && <p className="text-xs text-[#8a2c24]">{errors.cart}</p>}

            <button
              type="submit"
              disabled={createOrderMutation.isPending || items.length === 0}
              className="w-full h-14 bg-[#172B22] text-[#EDE6D8] hover:bg-[#252525] disabled:opacity-50 transition-colors text-xs uppercase tracking-[0.22em] font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {createOrderMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Confirming Order…
                </>
              ) : (
                `Confirm Order · ${formatPrice(subtotal)}`
              )}
            </button>
          </form>

          {/* ORDER SUMMARY */}
          <aside className="lg:col-span-5 lg:sticky lg:top-24 bg-[#F4EFE5] border border-[#252525]/14 p-6 sm:p-8">
            <h2 className="font-serif text-2xl text-[#252525] border-b border-[#252525]/12 pb-3 mb-5">
              Order Summary ({items.reduce((s, i) => s + i.quantity, 0)})
            </h2>

            {items.length === 0 ? (
              <div className="py-10 text-center">
                <p className="text-sm text-[#5f5a52] mb-4">Your shopping bag is currently empty.</p>
                <Link
                  href="/shop"
                  className="inline-block bg-[#172B22] text-[#EDE6D8] px-6 py-3 text-[11px] uppercase tracking-[0.18em]"
                >
                  Browse Collection
                </Link>
              </div>
            ) : (
              <>
                <ul className="divide-y divide-[#252525]/10 mb-6">
                  {items.map((item) => (
                    <li key={item.key} className="py-4 first:pt-0 flex gap-3.5">
                      <img
                        src={optimizeImageUrl(item.image, 220)}
                        alt={item.name}
                        className="w-18 h-24 object-cover object-top bg-[#E2D9C8] shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-serif text-lg leading-snug text-[#252525] line-clamp-1">
                            {item.name}
                          </p>
                          <button
                            type="button"
                            onClick={() => removeItem(item.key)}
                            className="text-[#5f5a52] hover:text-[#8a2c24] cursor-pointer"
                            aria-label="Remove item"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[10px] uppercase tracking-[0.14em] text-[#5f5a52] mt-1">
                          {item.size && <span>Size {item.size}</span>}
                          {item.color && (
                            <span className="inline-flex items-center gap-1">
                              <span
                                className="w-2 h-2 rounded-full border border-[#252525]/25"
                                style={{ backgroundColor: getColorHex(item.color) }}
                              />
                              {item.color}
                            </span>
                          )}
                        </div>
                        <div className="mt-2.5 flex items-center justify-between">
                          <div className="inline-flex items-center border border-[#252525]/20 bg-[#EDE6D8]">
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.key, item.quantity - 1)}
                              className="w-7 h-7 flex items-center justify-center hover:bg-[#E2D9C8] cursor-pointer"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="w-7 text-center text-xs">{item.quantity}</span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(item.key, item.quantity + 1)}
                              disabled={item.quantity >= item.stock}
                              className="w-7 h-7 flex items-center justify-center hover:bg-[#E2D9C8] disabled:opacity-35 cursor-pointer"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                          <span className="text-sm font-medium">
                            {formatPrice(item.price * item.quantity)}
                          </span>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>

                <div className="space-y-2.5 border-t border-[#252525]/12 pt-4 text-sm">
                  <div className="flex justify-between text-[#5f5a52]">
                    <span>Subtotal</span>
                    <span>{formatPrice(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-[#5f5a52]">
                    <span>Shipping</span>
                    <span className="text-[#172B22] font-medium uppercase text-[11px] tracking-[0.14em]">
                      Free
                    </span>
                  </div>
                  <div className="flex justify-between items-baseline pt-3 border-t border-[#252525]/15">
                    <span className="font-serif text-2xl text-[#252525]">Total Due</span>
                    <span className="text-xl font-medium text-[#172B22]">
                      {formatPrice(subtotal)}
                    </span>
                  </div>
                </div>
              </>
            )}

            <div className="mt-6 pt-4 border-t border-[#252525]/10 flex items-center gap-2 text-xs text-[#5f5a52]">
              <ShieldCheck className="h-4 w-4 text-[#172B22] shrink-0" />
              <span>14-day size exchange · Direct concierge support</span>
            </div>
          </aside>
        </div>
      </div>
    </PublicLayout>
  );
}
