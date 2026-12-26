import { Link, useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Printer, Loader2 } from "lucide-react";
import { customFetch } from "@workspace/api-client-react";
import type { OrderWithItems } from "@workspace/api-zod";
import { formatPrice } from "@/lib/utils";
import { STORE_INFO } from "@/lib/fashion";

export default function Invoice() {
  const { id } = useParams();
  const orderId = parseInt(id || "0", 10);

  const { data: order, isLoading } = useQuery({
    queryKey: ["invoice-order", orderId],
    queryFn: () => customFetch<OrderWithItems>(`/api/orders/${orderId}`),
    enabled: orderId > 0,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#EDE6D8] flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-[#172B22]" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-[#EDE6D8] flex flex-col items-center justify-center p-6">
        <p className="font-serif text-3xl text-[#252525] mb-4">Invoice not found</p>
        <Link href="/dashboard/orders" className="text-xs uppercase tracking-[0.18em] underline">
          Back to Orders
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#EDE6D8] py-8 px-4 print:bg-white print:p-0">
      <div className="max-w-3xl mx-auto">
        <div className="no-print flex items-center justify-between mb-6">
          <Link
            href="/dashboard/orders"
            className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-[#5f5a52] hover:text-[#172B22]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Orders
          </Link>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 bg-[#172B22] text-[#EDE6D8] px-5 py-2.5 text-[11px] uppercase tracking-[0.18em] hover:bg-[#252525] cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" /> Print / Save PDF
          </button>
        </div>

        <div className="bg-[#F4EFE5] border border-[#252525]/18 p-8 sm:p-12 print:bg-white print:border-none print:p-6">
          <div className="flex flex-col sm:flex-row justify-between gap-6 pb-8 border-b border-[#252525]/20 mb-8">
            <div>
              <h1 className="font-serif text-4xl tracking-[0.14em] text-[#252525] leading-none">
                Protagonist
              </h1>
              <p className="text-[9px] uppercase tracking-[0.38em] text-[#5f5a52] mt-1 mb-4">
                Wardrobe
              </p>
              <p className="text-xs text-[#5f5a52] leading-relaxed">
                {STORE_INFO.tagline}
                <br />
                {STORE_INFO.email}
                <br />
                {STORE_INFO.phoneDisplay}
                <br />
                {STORE_INFO.city}
              </p>
            </div>
            <div className="sm:text-right">
              <p className="text-[10px] uppercase tracking-[0.24em] text-[#172B22] mb-1">Invoice</p>
              <p className="font-serif text-3xl text-[#252525] mb-3">#{order.id}</p>
              <p className="text-xs text-[#5f5a52]">
                Date: <strong className="text-[#252525]">{new Date(order.createdAt).toLocaleDateString()}</strong>
              </p>
              <p className="text-xs text-[#5f5a52] capitalize mt-1">
                Status: <strong className="text-[#252525]">{order.status}</strong>
              </p>
              <p className="text-xs text-[#5f5a52] mt-1">
                Payment: <strong className="text-[#252525]">Cash on Delivery</strong>
              </p>
            </div>
          </div>

          <div className="mb-8 p-5 bg-[#EDE6D8] border border-[#252525]/12">
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#5f5a52] mb-2">Billed & Shipped To</p>
            <p className="font-serif text-2xl text-[#252525]">{order.customerName}</p>
            <p className="text-sm text-[#252525]/85 mt-1">{order.phone}</p>
            <p className="text-sm text-[#5f5a52] mt-1">
              {order.address}
              {order.city || order.governorate
                ? ` — ${[order.city, order.governorate].filter(Boolean).join(", ")}`
                : ""}
            </p>
            {order.deliveryNotes && (
              <p className="text-xs italic text-[#5f5a52] mt-2">Note: {order.deliveryNotes}</p>
            )}
          </div>

          <table className="w-full text-left border-collapse text-sm mb-8">
            <thead>
              <tr className="border-b-2 border-[#252525] text-[10px] uppercase tracking-[0.18em] text-[#252525]">
                <th className="py-3 pr-3 font-medium">Piece</th>
                <th className="py-3 px-3 font-medium">Variant</th>
                <th className="py-3 px-3 text-center font-medium">Qty</th>
                <th className="py-3 px-3 text-right font-medium">Unit Price</th>
                <th className="py-3 pl-3 text-right font-medium">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#252525]/15 border-b-2 border-[#252525]">
              {order.items.map((item) => (
                <tr key={item.id}>
                  <td className="py-4 pr-3 font-medium text-[#252525]">{item.productName}</td>
                  <td className="py-4 px-3 text-xs text-[#5f5a52]">
                    {[item.size, item.color].filter(Boolean).join(" / ") || "Standard"}
                  </td>
                  <td className="py-4 px-3 text-center">{item.quantity}</td>
                  <td className="py-4 px-3 text-right text-[#5f5a52]">{formatPrice(item.unitPrice)}</td>
                  <td className="py-4 pl-3 text-right font-medium">
                    {formatPrice(item.unitPrice * item.quantity)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="flex justify-end">
            <div className="w-64 space-y-2.5 text-sm">
              <div className="flex justify-between text-[#5f5a52]">
                <span>Subtotal</span>
                <span>{formatPrice(order.totalAmount)}</span>
              </div>
              <div className="flex justify-between text-[#5f5a52] pb-3 border-b border-[#252525]/15">
                <span>Shipping</span>
                <span className="text-[#172B22] font-medium uppercase text-[11px] tracking-[0.14em]">
                  Free
                </span>
              </div>
              <div className="flex justify-between items-baseline pt-1">
                <span className="font-serif text-2xl text-[#252525]">Total Due</span>
                <span className="text-xl font-medium text-[#172B22]">
                  {formatPrice(order.totalAmount)}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-14 pt-6 border-t border-[#252525]/12 text-center text-xs text-[#5f5a52]">
            <p className="font-serif text-lg text-[#252525] mb-1">Thank you for choosing {STORE_INFO.brandName}.</p>
            <p>14-day size exchanges accepted on unworn items with original tags.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
