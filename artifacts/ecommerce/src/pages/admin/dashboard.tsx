import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  AlertTriangle,
  CheckCircle2,
  Clock,
  DollarSign,
  Package,
  ShoppingCart,
  Users,
  XCircle,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { customFetch } from "@workspace/api-client-react";
import type { DashboardStats, Order } from "@workspace/api-zod";
import { AdminLayout } from "@/components/admin-layout";
import { formatPrice } from "@/lib/utils";
import { ORDER_STATUS_META } from "@/lib/fashion";

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["dashboard-stats"],
    queryFn: () => customFetch<DashboardStats>("/api/dashboard/stats"),
  });

  const { data: recentOrders = [], isLoading: ordersLoading } = useQuery({
    queryKey: ["dashboard-recent-orders"],
    queryFn: () => customFetch<Order[]>("/api/dashboard/recent-orders"),
  });

  const chartData = stats
    ? [
        { name: "Pending", value: stats.pendingOrders, fill: "#b59356" },
        { name: "Confirmed", value: stats.confirmedOrders, fill: "#3e594c" },
        { name: "Shipped", value: stats.shippedOrders ?? 0, fill: "#252525" },
        { name: "Delivered", value: stats.deliveredOrders, fill: "#172B22" },
        { name: "Cancelled", value: stats.cancelledOrders, fill: "#8a2c24" },
      ]
    : [];

  return (
    <AdminLayout>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 border-b border-[#252525]/12 pb-6">
        <div>
          <p className="text-[10px] uppercase tracking-[0.24em] text-[#172B22] font-medium mb-1">
            Performance Summary
          </p>
          <h1 className="font-serif text-4xl text-[#252525]">Dashboard Overview</h1>
        </div>
        <div className="flex gap-3">
          <Link
            href="/dashboard/products"
            className="px-5 py-2.5 bg-[#172B22] text-[#EDE6D8] text-[10px] uppercase tracking-[0.18em] hover:bg-[#252525] transition-colors"
          >
            Manage Products
          </Link>
          <Link
            href="/dashboard/orders"
            className="px-5 py-2.5 border border-[#252525]/30 text-[#252525] text-[10px] uppercase tracking-[0.18em] hover:bg-[#F4EFE5] transition-colors"
          >
            View Orders
          </Link>
        </div>
      </div>

      {/* KPI Grid */}
      {statsLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-28 bg-[#E2D9C8] animate-pulse" />
          ))}
        </div>
      ) : stats ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="bg-[#172B22] text-[#EDE6D8] p-5 col-span-2 sm:col-span-1">
            <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.18em] text-[#EDE6D8]/70 mb-3">
              <span>Total Sales</span>
              <DollarSign className="h-4 w-4" strokeWidth={1.5} />
            </div>
            <p className="font-serif text-3xl">{formatPrice(stats.totalRevenue)}</p>
            <p className="text-[11px] text-[#EDE6D8]/60 mt-1">Excluding cancelled</p>
          </div>

          <div className="bg-[#F4EFE5] border border-[#252525]/12 p-5">
            <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.18em] text-[#5f5a52] mb-3">
              <span>Total Orders</span>
              <ShoppingCart className="h-4 w-4 text-[#172B22]" strokeWidth={1.5} />
            </div>
            <p className="font-serif text-3xl text-[#252525]">{stats.totalOrders}</p>
            <p className="text-[11px] text-[#5f5a52] mt-1">{stats.pendingOrders} awaiting review</p>
          </div>

          <div className="bg-[#F4EFE5] border border-[#252525]/12 p-5">
            <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.18em] text-[#5f5a52] mb-3">
              <span>Pending</span>
              <Clock className="h-4 w-4 text-[#8a6522]" strokeWidth={1.5} />
            </div>
            <p className="font-serif text-3xl text-[#252525]">{stats.pendingOrders}</p>
            <p className="text-[11px] text-[#5f5a52] mt-1">{stats.confirmedOrders} confirmed</p>
          </div>

          <div className="bg-[#F4EFE5] border border-[#252525]/12 p-5">
            <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.18em] text-[#5f5a52] mb-3">
              <span>Completed</span>
              <CheckCircle2 className="h-4 w-4 text-[#172B22]" strokeWidth={1.5} />
            </div>
            <p className="font-serif text-3xl text-[#252525]">{stats.deliveredOrders}</p>
            <p className="text-[11px] text-[#5f5a52] mt-1">{stats.shippedOrders ?? 0} in transit</p>
          </div>

          <div className="bg-[#F4EFE5] border border-[#252525]/12 p-5">
            <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.18em] text-[#5f5a52] mb-3">
              <span>Cancelled</span>
              <XCircle className="h-4 w-4 text-[#8a2c24]" strokeWidth={1.5} />
            </div>
            <p className="font-serif text-3xl text-[#252525]">{stats.cancelledOrders}</p>
          </div>

          <div className="bg-[#F4EFE5] border border-[#252525]/12 p-5">
            <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.18em] text-[#5f5a52] mb-3">
              <span>Active Pieces</span>
              <Package className="h-4 w-4 text-[#172B22]" strokeWidth={1.5} />
            </div>
            <p className="font-serif text-3xl text-[#252525]">{stats.publishedProducts ?? stats.totalProducts}</p>
            <p className="text-[11px] text-[#5f5a52] mt-1">{stats.totalProducts} total in catalog</p>
          </div>

          <div className="bg-[#F4EFE5] border border-[#252525]/12 p-5">
            <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.18em] text-[#5f5a52] mb-3">
              <span>Low Stock</span>
              <AlertTriangle className="h-4 w-4 text-[#8a6522]" strokeWidth={1.5} />
            </div>
            <p className="font-serif text-3xl text-[#252525]">{stats.lowStockProducts ?? 0}</p>
            <p className="text-[11px] text-[#5f5a52] mt-1">5 units or fewer</p>
          </div>

          <div className="bg-[#F4EFE5] border border-[#252525]/12 p-5">
            <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.18em] text-[#5f5a52] mb-3">
              <span>Newsletter</span>
              <Users className="h-4 w-4 text-[#172B22]" strokeWidth={1.5} />
            </div>
            <p className="font-serif text-3xl text-[#252525]">{stats.totalSubscribers ?? 0}</p>
            <p className="text-[11px] text-[#5f5a52] mt-1">Protagonist subscribers</p>
          </div>
        </div>
      ) : null}

      {/* Chart & Recent Orders */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Status Chart */}
        <div className="lg:col-span-5 bg-[#F4EFE5] border border-[#252525]/12 p-6">
          <p className="text-[10px] uppercase tracking-[0.2em] text-[#5f5a52] mb-1">Breakdown</p>
          <h2 className="font-serif text-2xl text-[#252525] mb-6">Orders by Status</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 4, right: 8, left: -24, bottom: 0 }}>
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#5f5a52" }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#5f5a52" }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#EDE6D8",
                    borderColor: "rgba(37,37,37,0.2)",
                    borderRadius: 2,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="value" radius={[2, 2, 0, 0]}>
                  {chartData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Recent Orders */}
        <div className="lg:col-span-7 bg-[#F4EFE5] border border-[#252525]/12 p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#5f5a52] mb-1">Latest Activity</p>
              <h2 className="font-serif text-2xl text-[#252525]">Recent Orders</h2>
            </div>
            <Link
              href="/dashboard/orders"
              className="text-[10px] uppercase tracking-[0.18em] text-[#172B22] inline-flex items-center gap-1 hover:underline"
            >
              View All <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          {ordersLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-12 bg-[#E2D9C8] animate-pulse" />
              ))}
            </div>
          ) : recentOrders.length === 0 ? (
            <p className="py-12 text-center text-sm text-[#5f5a52]">No orders received yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#252525]/12 text-[10px] uppercase tracking-[0.16em] text-[#5f5a52]">
                    <th className="py-2.5 pr-3 font-medium">Order</th>
                    <th className="py-2.5 pr-3 font-medium">Client</th>
                    <th className="py-2.5 pr-3 font-medium">Status</th>
                    <th className="py-2.5 text-right font-medium">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#252525]/8">
                  {recentOrders.slice(0, 7).map((order) => {
                    const meta = ORDER_STATUS_META[order.status] ?? ORDER_STATUS_META.pending;
                    return (
                      <tr key={order.id} className="hover:bg-[#EDE6D8]/60 transition-colors">
                        <td className="py-3 pr-3 font-medium">
                          <Link href={`/dashboard/orders/${order.id}/invoice`} className="hover:underline">
                            #{order.id}
                          </Link>
                        </td>
                        <td className="py-3 pr-3">
                          <p className="font-medium text-[#252525]">{order.customerName}</p>
                          <p className="text-[11px] text-[#5f5a52]">{order.city || order.phone}</p>
                        </td>
                        <td className="py-3 pr-3">
                          <span
                            className={`inline-block px-2.5 py-0.5 text-[10px] uppercase tracking-[0.14em] border ${meta.bg} ${meta.text} ${meta.border}`}
                          >
                            {meta.label}
                          </span>
                        </td>
                        <td className="py-3 text-right font-medium">
                          {formatPrice(order.totalAmount)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
