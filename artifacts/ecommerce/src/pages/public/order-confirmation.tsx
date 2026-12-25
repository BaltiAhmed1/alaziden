import { Link, useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Check, MessageCircle, ArrowRight, MapPin, Phone, User, Banknote } from "lucide-react";
import { customFetch } from "@workspace/api-client-react";
import type { OrderWithItems } from "@workspace/api-zod";
import { PublicLayout } from "@/components/layout";
import { formatPrice } from "@/lib/utils";
import { STORE_INFO, getColorHex } from "@/lib/fashion";

const STEPS = [
  { key: "pending", label: "Order Placed" },
  { key: "confirmed", label: "Confirmed" },
  { key: "shipped", label: "Dispatched" },
  { key: "delivered", label: "Delivered" },
];

export default function OrderConfirmation() {
  const { orderId } = useParams();
  const id = parseInt(orderId || "0", 10);

  const { data: order, isLoading } = useQuery({
    queryKey: ["order-confirmation", id],
    queryFn: () => customFetch<OrderWithItems>(`/api/orders/${id}`),
    enabled: id > 0,
  });

  const activeStepIndex = order
    ? Math.max(
        0,
        STEPS.findIndex((s) => s.key === order.status)
      )
    : 0;

  const isCancelled = order?.status === "cancelled";

  const whatsappUrl = order
    ? `https://wa.me/${STORE_INFO.whatsappDigits}?text=${encodeURIComponent(
        `Hello ${STORE_INFO.brandName}, I just placed order #${order.id} (${formatPrice(order.totalAmount)}). Please confirm my delivery.`
      )}`
    : "#";

  return (
    <PublicLayout>
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12 lg:py-20">
        {isLoading && (
          <div className="space-y-6 animate-pulse">
            <div className="h-14 w-14 mx-auto bg-[#E2D9C8]" />
            <div className="h-10 w-2/3 mx-auto bg-[#E2D9C8]" />
            <div className="h-64 w-full bg-[#E2D9C8]" />
          </div>
        )}

        {!isLoading && !order && (
          <div className="py-20 text-center bg-[#F4EFE5] border border-[#252525]/14 px-6">
            <h1 className="font-serif text-4xl text-[#252525] mb-3">Order Not Found</h1>
            <p className="text-sm text-[#5f5a52] mb-8">
              We could not locate this order reference. Please check the link or contact our concierge.
            </p>
            <Link
              href="/shop"
              className="inline-flex items-center gap-2 bg-[#172B22] text-[#EDE6D8] px-8 py-3.5 text-[11px] uppercase tracking-[0.2em]"
            >
              Return to Shop <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}

        {order && (
          <div className="space-y-8">
            {/* Header */}
            <div className="text-center">
              <div className="w-14 h-14 mx-auto mb-5 bg-[#172B22] text-[#EDE6D8] flex items-center justify-center">
                <Check className="h-6 w-6" strokeWidth={1.8} />
              </div>
              <p className="text-[10px] uppercase tracking-[0.26em] text-[#172B22] font-medium mb-2">
                {isCancelled ? "Order Cancelled" : "Order Received"}
              </p>
              <h1 className="font-serif text-4xl sm:text-5xl text-[#252525] mb-3">
                Thank you, {order.customerName.split(" ")[0]}.
              </h1>
              <p className="text-sm text-[#5f5a52]">
                Reference <span className="font-medium text-[#252525]">#{order.id}</span> · Our concierge will reach out shortly to confirm dispatch.
              </p>
            </div>

            {/* Dynamic Status Tracker */}
            {!isCancelled && (
              <div className="grid grid-cols-4 gap-2 pt-2">
                {STEPS.map((step, i) => {
                  const done = i <= activeStepIndex;
                  return (
                    <div key={step.key} className="text-center">
                      <div
                        className={`h-1 w-full mb-2.5 ${
                          done ? "bg-[#172B22]" : "bg-[#252525]/15"
                        }`}
                      />
                      <span
                        className={`text-[10px] uppercase tracking-[0.14em] ${
                          done ? "text-[#172B22] font-medium" : "text-[#5f5a52]"
                        }`}
                      >
                        {step.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Receipt Card */}
            <div className="bg-[#F4EFE5] border border-[#252525]/15 divide-y divide-[#252525]/12">
              {/* Customer details */}
              <div className="p-6 sm:p-8 grid grid-cols-1 sm:grid-cols-2 gap-5 text-sm">
                <div className="flex gap-3">
                  <User className="h-4 w-4 text-[#172B22] shrink-0 mt-0.5" strokeWidth={1.5} />
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.16em] text-[#5f5a52] mb-0.5">Recipient</p>
                    <p className="font-medium text-[#252525]">{order.customerName}</p>
                  </div>
                </div>
                <div className="flex gap-3">
                  <Phone className="h-4 w-4 text-[#172B22] shrink-0 mt-0.5" strokeWidth={1.5} />
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.16em] text-[#5f5a52] mb-0.5">Phone</p>
                    <p className="font-medium text-[#252525]">{order.phone}</p>
                  </div>
                </div>
                <div className="flex gap-3 sm:col-span-2">
                  <MapPin className="h-4 w-4 text-[#172B22] shrink-0 mt-0.5" strokeWidth={1.5} />
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.16em] text-[#5f5a52] mb-0.5">Delivery Address</p>
                    <p className="font-medium text-[#252525]">
                      {order.address}
                      {order.city || order.governorate
                        ? ` — ${[order.city, order.governorate].filter(Boolean).join(", ")}`
                        : ""}
                    </p>
                    {order.deliveryNotes && (
                      <p className="text-xs text-[#5f5a52] mt-1">Note: {order.deliveryNotes}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Items */}
              <div className="p-6 sm:p-8">
                <p className="text-[10px] uppercase tracking-[0.2em] text-[#5f5a52] mb-4">
                  Ordered Pieces
                </p>
                <ul className="space-y-3">
                  {order.items.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-start justify-between gap-4 text-sm pb-3 border-b border-[#252525]/8 last:border-b-0 last:pb-0"
                    >
                      <div>
                        <p className="font-serif text-lg text-[#252525] leading-snug">
                          {item.quantity} × {item.productName}
                        </p>
                        {(item.size || item.color) && (
                          <div className="flex items-center gap-3 text-[10px] uppercase tracking-[0.14em] text-[#5f5a52] mt-1">
                            {item.size && <span>Size: {item.size}</span>}
                            {item.color && (
                              <span className="inline-flex items-center gap-1">
                                <span
                                  className="w-2.5 h-2.5 rounded-full border border-[#252525]/25"
                                  style={{ backgroundColor: getColorHex(item.color) }}
                                />
                                {item.color}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                      <span className="font-medium text-[#252525] shrink-0">
                        {formatPrice(item.unitPrice * item.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="mt-6 pt-4 border-t border-[#252525]/15 flex items-baseline justify-between">
                  <span className="font-serif text-2xl text-[#252525]">Total Due</span>
                  <span className="text-xl font-medium text-[#172B22]">
                    {formatPrice(order.totalAmount)}
                  </span>
                </div>
              </div>

              {/* Payment Note */}
              <div className="px-6 sm:px-8 py-5 bg-[#172B22]/7 flex items-center gap-3">
                <Banknote className="h-5 w-5 text-[#172B22] shrink-0" strokeWidth={1.6} />
                <p className="text-xs text-[#252525]/85">
                  <strong className="font-medium text-[#172B22]">Cash on Delivery:</strong>{" "}
                  Please have {formatPrice(order.totalAmount)} ready upon arrival.
                </p>
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-3">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 h-13 bg-[#172B22] text-[#EDE6D8] hover:bg-[#252525] transition-colors text-[11px] uppercase tracking-[0.2em] font-medium inline-flex items-center justify-center gap-2"
              >
                <MessageCircle className="h-4 w-4" /> Confirm via WhatsApp
              </a>
              <Link
                href="/shop"
                className="flex-1 h-13 border border-[#252525] text-[#252525] hover:bg-[#252525] hover:text-[#EDE6D8] transition-colors text-[11px] uppercase tracking-[0.2em] font-medium inline-flex items-center justify-center gap-2"
              >
                Continue Shopping
              </Link>
            </div>
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
