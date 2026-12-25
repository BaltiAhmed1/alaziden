import { useState } from "react";
import { Link } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Search,
  FileText,
  Trash2,
  Eye,
  X,
  Loader2,
  MapPin,
  Phone,
  User,
} from "lucide-react";
import { customFetch } from "@workspace/api-client-react";
import type { Order, OrderWithItems } from "@workspace/api-zod";
import { AdminLayout } from "@/components/admin-layout";
import { useToast } from "@/hooks/use-toast";
import { formatPrice } from "@/lib/utils";
import { ORDER_STATUS_META, getColorHex } from "@/lib/fashion";

const STATUS_OPTIONS = ["all", "pending", "confirmed", "shipped", "delivered", "cancelled"];

export default function OrdersManagement() {
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const qs = new URLSearchParams();
  if (statusFilter !== "all") qs.set("status", statusFilter);
  if (searchQuery.trim()) qs.set("search", searchQuery.trim());

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ["admin-orders", statusFilter, searchQuery.trim()],
    queryFn: () => customFetch<Order[]>(`/api/orders${qs.toString() ? `?${qs.toString()}` : ""}`),
  });

  const { data: orderDetail, isLoading: detailLoading } = useQuery({
    queryKey: ["admin-order-detail", selectedOrderId],
    queryFn: () => customFetch<OrderWithItems>(`/api/orders/${selectedOrderId}`),
    enabled: Boolean(selectedOrderId),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: string }) =>
      customFetch<Order>(`/api/orders/${id}/status`, {
        method: "PUT",
        body: JSON.stringify({ status }),
      }),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
      queryClient.invalidateQueries({ queryKey: ["admin-order-detail", updated.id] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-recent-orders"] });
      toast({
        title: "Status updated",
        description: `Order #${updated.id} marked as ${updated.status}.`,
      });
    },
    onError: (err: any) => {
      toast({
        title: "Update failed",
        description: err?.data?.error || "Unable to update order status.",
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => customFetch(`/api/orders/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard-stats"] });
      setSelectedOrderId(null);
      toast({ title: "Order deleted" });
    },
    onError: () => {
      toast({ title: "Delete failed", variant: "destructive" });
    },
  });

  return (
    <AdminLayout>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 border-b border-[#252525]/12 pb-6">
        <div>
          <p className="text-[10px] uppercase tracking-[0.24em] text-[#172B22] font-medium mb-1">
            Client Fulfillment
          </p>
          <h1 className="font-serif text-4xl text-[#252525]">Orders</h1>
        </div>
        <span className="text-xs text-[#5f5a52]">{orders.length} orders shown</span>
      </div>

      {/* Filters */}
      <div className="space-y-4 mb-6">
        <div className="relative max-w-md">
          <Search className="h-4 w-4 text-[#5f5a52] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by order ID, client name, phone, or city…"
            className="w-full h-11 pl-10 pr-4 bg-[#F4EFE5] border border-[#252525]/20 text-sm focus:outline-none focus:border-[#172B22]"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {STATUS_OPTIONS.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-4 py-1.5 text-[10px] uppercase tracking-[0.16em] border transition-colors cursor-pointer ${
                statusFilter === st
                  ? "bg-[#172B22] text-[#EDE6D8] border-[#172B22]"
                  : "bg-[#F4EFE5] border-[#252525]/18 text-[#252525] hover:border-[#172B22]"
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Orders Table */}
      {isLoading ? (
        <div className="py-20 text-center text-sm text-[#5f5a52]">
          <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2 text-[#172B22]" />
          Loading orders…
        </div>
      ) : orders.length === 0 ? (
        <div className="py-20 text-center bg-[#F4EFE5] border border-[#252525]/12">
          <p className="font-serif text-2xl text-[#252525] mb-1">No orders found</p>
          <p className="text-sm text-[#5f5a52]">Try clearing your search or status filter.</p>
        </div>
      ) : (
        <div className="bg-[#F4EFE5] border border-[#252525]/12 overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#252525]/15 bg-[#E2D9C8]/50 text-[10px] uppercase tracking-[0.16em] text-[#5f5a52]">
                <th className="py-3.5 px-4 font-medium">Order</th>
                <th className="py-3.5 px-4 font-medium">Date</th>
                <th className="py-3.5 px-4 font-medium">Client</th>
                <th className="py-3.5 px-4 font-medium">Destination</th>
                <th className="py-3.5 px-4 font-medium">Total</th>
                <th className="py-3.5 px-4 font-medium">Status</th>
                <th className="py-3.5 px-4 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#252525]/10">
              {orders.map((order) => {
                const meta = ORDER_STATUS_META[order.status] ?? ORDER_STATUS_META.pending;
                return (
                  <tr key={order.id} className="hover:bg-[#EDE6D8]/60 transition-colors">
                    <td className="py-3.5 px-4 font-medium">#{order.id}</td>
                    <td className="py-3.5 px-4 text-xs text-[#5f5a52] whitespace-nowrap">
                      {new Date(order.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-[#252525]">{order.customerName}</p>
                      <p className="text-xs text-[#5f5a52]">{order.phone}</p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#5f5a52] max-w-[180px] truncate">
                      {[order.city, order.governorate].filter(Boolean).join(", ") || order.address}
                    </td>
                    <td className="py-3.5 px-4 font-medium whitespace-nowrap">
                      {formatPrice(order.totalAmount)}
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        value={order.status}
                        onChange={(e) =>
                          statusMutation.mutate({ id: order.id, status: e.target.value })
                        }
                        className={`h-8 px-2.5 text-[10px] uppercase tracking-[0.14em] border font-medium cursor-pointer focus:outline-none ${meta.bg} ${meta.text} ${meta.border}`}
                      >
                        <option value="pending">Pending</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="shipped">Shipped</option>
                        <option value="delivered">Delivered</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setSelectedOrderId(order.id)}
                        className="p-2 text-[#172B22] hover:text-[#252525] cursor-pointer"
                        aria-label="View order details"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <Link
                        href={`/dashboard/orders/${order.id}/invoice`}
                        className="inline-flex p-2 text-[#252525] hover:text-[#172B22]"
                        aria-label="Open invoice"
                      >
                        <FileText className="h-4 w-4" />
                      </Link>
                      {order.status === "cancelled" && (
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Permanently delete order #${order.id}?`)) {
                              deleteMutation.mutate(order.id);
                            }
                          }}
                          className="p-2 text-[#8a2c24] cursor-pointer"
                          aria-label="Delete order"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Order Detail Modal */}
      {selectedOrderId && (
        <div
          className="fixed inset-0 z-50 bg-[#252525]/60 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => setSelectedOrderId(null)}
        >
          <div
            className="w-full max-w-xl max-h-[90vh] bg-[#EDE6D8] border border-[#252525]/25 flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#252525]/15 bg-[#F4EFE5]">
              <div>
                <p className="text-[10px] uppercase tracking-[0.2em] text-[#172B22]">Order Detail</p>
                <h2 className="font-serif text-3xl">#{selectedOrderId}</h2>
              </div>
              <button type="button" onClick={() => setSelectedOrderId(null)} className="p-2 cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {detailLoading || !orderDetail ? (
                <div className="py-10 text-center">
                  <Loader2 className="h-5 w-5 animate-spin mx-auto text-[#172B22]" />
                </div>
              ) : (
                <>
                  <div className="bg-[#F4EFE5] border border-[#252525]/12 p-4 space-y-2.5 text-sm">
                    <p className="flex items-center gap-2 font-medium">
                      <User className="h-4 w-4 text-[#172B22]" /> {orderDetail.customerName}
                    </p>
                    <p className="flex items-center gap-2 text-[#5f5a52]">
                      <Phone className="h-4 w-4 text-[#172B22]" /> {orderDetail.phone}
                    </p>
                    <p className="flex items-start gap-2 text-[#5f5a52]">
                      <MapPin className="h-4 w-4 text-[#172B22] shrink-0 mt-0.5" />
                      <span>
                        {orderDetail.address}
                        {orderDetail.city || orderDetail.governorate
                          ? ` — ${[orderDetail.city, orderDetail.governorate].filter(Boolean).join(", ")}`
                          : ""}
                      </span>
                    </p>
                    {orderDetail.deliveryNotes && (
                      <p className="text-xs italic text-[#5f5a52] pt-1 border-t border-[#252525]/10">
                        Instructions: {orderDetail.deliveryNotes}
                      </p>
                    )}
                  </div>

                  <div>
                    <p className="text-[10px] uppercase tracking-[0.18em] text-[#5f5a52] mb-3">
                      Ordered Garments
                    </p>
                    <ul className="divide-y divide-[#252525]/10 border border-[#252525]/12 bg-[#F4EFE5]">
                      {orderDetail.items.map((item) => (
                        <li key={item.id} className="p-3.5 flex items-center justify-between gap-3 text-sm">
                          <div>
                            <p className="font-medium text-[#252525]">
                              {item.quantity} × {item.productName}
                            </p>
                            {(item.size || item.color) && (
                              <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.12em] text-[#5f5a52] mt-0.5">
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
                            )}
                          </div>
                          <span className="font-medium">
                            {formatPrice(item.unitPrice * item.quantity)}
                          </span>
                        </li>
                      ))}
                    </ul>
                    <div className="flex justify-between items-baseline pt-4">
                      <span className="font-serif text-xl">Total (COD)</span>
                      <span className="text-lg font-medium text-[#172B22]">
                        {formatPrice(orderDetail.totalAmount)}
                      </span>
                    </div>
                  </div>

                  {/* Quick Actions */}
                  <div className="flex flex-wrap gap-2 pt-2 border-t border-[#252525]/12">
                    {["confirmed", "shipped", "delivered", "cancelled"].map((st) => (
                      <button
                        key={st}
                        type="button"
                        disabled={orderDetail.status === st || statusMutation.isPending}
                        onClick={() => statusMutation.mutate({ id: orderDetail.id, status: st })}
                        className={`px-4 py-2 text-[10px] uppercase tracking-[0.16em] border transition-colors cursor-pointer disabled:opacity-40 ${
                          st === "cancelled"
                            ? "border-[#8a2c24]/40 text-[#8a2c24] hover:bg-[#8a2c24] hover:text-[#EDE6D8]"
                            : "border-[#172B22]/40 text-[#172B22] hover:bg-[#172B22] hover:text-[#EDE6D8]"
                        }`}
                      >
                        Mark {st}
                      </button>
                    ))}
                    <Link
                      href={`/dashboard/orders/${orderDetail.id}/invoice`}
                      className="ml-auto px-4 py-2 bg-[#252525] text-[#EDE6D8] text-[10px] uppercase tracking-[0.16em] inline-flex items-center gap-1.5"
                    >
                      <FileText className="h-3.5 w-3.5" /> Invoice
                    </Link>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
