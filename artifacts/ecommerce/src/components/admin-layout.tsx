import React, { useState } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth";
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  LogOut,
  Tags,
  Settings,
  Menu,
  X,
  ExternalLink,
} from "lucide-react";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/orders", label: "Orders", icon: ShoppingCart },
  { href: "/dashboard/products", label: "Products", icon: Package },
  { href: "/dashboard/categories", label: "Categories", icon: Tags },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const { logout, admin, isAuthenticated, isLoading } = useAuth();
  const [location, setLocation] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#EDE6D8] flex items-center justify-center text-xs uppercase tracking-[0.2em] text-[#172B22]">
        Loading Protagonist Console…
      </div>
    );
  }

  if (!isAuthenticated && location !== "/dashboard/login") {
    setLocation("/dashboard/login");
    return null;
  }

  const handleLogout = () => {
    logout();
    setLocation("/dashboard/login");
  };

  return (
    <div className="min-h-screen bg-[#EDE6D8] text-[#252525] flex flex-col lg:flex-row">
      {/* Mobile Top Bar */}
      <div className="lg:hidden sticky top-0 z-30 h-16 bg-[#172B22] text-[#EDE6D8] px-4 flex items-center justify-between border-b border-[#EDE6D8]/12">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="p-2 -ml-2 cursor-pointer"
            aria-label="Open navigation"
          >
            <Menu className="h-5 w-5" strokeWidth={1.5} />
          </button>
          <span className="font-serif text-xl tracking-[0.14em]">Protagonist</span>
          <span className="text-[9px] uppercase tracking-[0.25em] text-[#EDE6D8]/60">Wardrobe Admin</span>
        </div>
        <Link
          href="/"
          className="text-[10px] uppercase tracking-[0.16em] text-[#EDE6D8]/80 inline-flex items-center gap-1"
        >
          Store <ExternalLink className="h-3 w-3" />
        </Link>
      </div>

      {/* Mobile overlay */}
      <div
        className={`fixed inset-0 z-40 bg-[#252525]/50 lg:hidden transition-opacity ${
          mobileOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
        onClick={() => setMobileOpen(false)}
      />

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-dvh w-64 shrink-0 bg-[#172B22] text-[#EDE6D8] flex flex-col transition-transform duration-300 lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="h-20 px-6 flex items-center justify-between border-b border-[#EDE6D8]/12">
          <Link href="/dashboard" className="block leading-none">
            <span className="font-serif text-2xl tracking-[0.16em] block">Protagonist</span>
            <span className="text-[9px] uppercase tracking-[0.34em] text-[#EDE6D8]/55 mt-1 block">
              Wardrobe Console
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-1.5 text-[#EDE6D8]/70 cursor-pointer"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 py-6 px-4 space-y-1.5 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const isActive =
              item.href === "/dashboard"
                ? location === "/dashboard"
                : location.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 text-xs uppercase tracking-[0.16em] transition-colors ${
                  isActive
                    ? "bg-[#EDE6D8] text-[#172B22] font-medium"
                    : "text-[#EDE6D8]/75 hover:text-[#EDE6D8] hover:bg-[#EDE6D8]/10"
                }`}
              >
                <item.icon className="h-4 w-4 shrink-0" strokeWidth={1.6} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#EDE6D8]/12 space-y-2">
          <Link
            href="/"
            className="flex items-center justify-between px-4 py-2.5 text-[11px] uppercase tracking-[0.14em] text-[#EDE6D8]/70 hover:text-[#EDE6D8] hover:bg-[#EDE6D8]/10 transition-colors"
          >
            <span>View Storefront</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
          <div className="px-4 py-2 flex items-center justify-between">
            <span className="text-[11px] text-[#EDE6D8]/50 truncate">
              {admin?.username || "admin"}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-[#EDE6D8]/75 hover:text-[#EDE6D8] cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" /> Exit
            </button>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 min-w-0">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-8 lg:py-10">
          {children}
        </div>
      </main>
    </div>
  );
}
