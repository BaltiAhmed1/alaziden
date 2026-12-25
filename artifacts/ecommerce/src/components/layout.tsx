import React, { useState, useEffect, useRef } from "react";
import { Link, useLocation } from "wouter";
import {
  Search,
  ShoppingBag,
  Menu,
  X,
  Instagram,
  Facebook,
  Phone,
  Mail,
  ArrowRight,
  ChevronRight,
} from "lucide-react";
import { useCart } from "@/lib/cart";
import { CartDrawer } from "@/components/cart-drawer";
import { STORE_INFO } from "@/lib/fashion";

const NAV_LINKS = [
  { href: "/shop", label: "Shop All" },
  { href: "/shop?new=true", label: "New Arrivals" },
  { href: "/shop?category=Outerwear", label: "Outerwear" },
  { href: "/shop?category=Knitwear", label: "Knitwear" },
  { href: "/shop?category=Dresses", label: "Dresses" },
  { href: "/shop?category=Accessories", label: "Accessories" },
];

export function PublicLayout({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [scrolled, setScrolled] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const { itemCount, openDrawer } = useCart();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (searchOpen) searchInputRef.current?.focus();
  }, [searchOpen]);

  useEffect(() => {
    setMobileMenuOpen(false);
    setSearchOpen(false);
  }, [location]);

  useEffect(() => {
    document.body.style.overflow = mobileMenuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileMenuOpen]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    setLocation(`/shop?search=${encodeURIComponent(q)}`);
    setSearchOpen(false);
    setSearchQuery("");
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#EDE6D8] text-[#252525] overflow-x-clip">
      {/* ── ANNOUNCEMENT BAR ── */}
      <div className="bg-[#172B22] text-[#EDE6D8] text-[10px] sm:text-[11px] uppercase tracking-[0.2em] py-2.5 px-4 text-center">
        <span>{STORE_INFO.shippingNote}</span>
        <span className="hidden sm:inline opacity-40 mx-3">|</span>
        <span className="hidden sm:inline">Cash on Delivery Nationwide</span>
      </div>

      {/* ── NAVIGATION BAR ── */}
      <header
        className={`sticky top-0 z-40 border-b transition-all duration-300 ${
          scrolled
            ? "bg-[#EDE6D8]/95 backdrop-blur-md border-[#252525]/15"
            : "bg-[#EDE6D8] border-[#252525]/10"
        }`}
      >
        <div className="max-w-[1380px] mx-auto px-4 sm:px-8 h-16 lg:h-[72px] flex items-center justify-between gap-4">
          {/* Left: Mobile menu + Brand wordmark */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-[#252525] hover:text-[#172B22] cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" strokeWidth={1.5} />
            </button>
            <Link href="/" className="flex flex-col leading-none group">
              <span className="font-serif text-[26px] sm:text-[30px] tracking-[0.14em] font-medium text-[#252525] group-hover:text-[#172B22] transition-colors">
                protagonist
              </span>
              <span className="text-[8px] uppercase tracking-[0.38em] text-[#5f5a52] pl-0.5 mt-0.5">
                Atelier
              </span>
            </Link>
          </div>

          {/* Center: Desktop Nav */}
          <nav className="hidden lg:flex items-center gap-7 xl:gap-9" aria-label="Main navigation">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-[11px] uppercase tracking-[0.18em] text-[#252525]/85 hover:text-[#172B22] transition-colors relative py-1 after:content-[''] after:absolute after:left-0 after:bottom-0 after:w-0 after:h-[1px] after:bg-[#172B22] hover:after:w-full after:transition-all after:duration-300"
              >
                {link.label}
              </Link>
            ))}
            <a
              href="/#brand-story"
              className="text-[11px] uppercase tracking-[0.18em] text-[#252525]/85 hover:text-[#172B22] transition-colors relative py-1 after:content-[''] after:absolute after:left-0 after:bottom-0 after:w-0 after:h-[1px] after:bg-[#172B22] hover:after:w-full after:transition-all after:duration-300"
            >
              Our Story
            </a>
          </nav>

          {/* Right: Actions */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              className="p-2 text-[#252525] hover:text-[#172B22] transition-colors cursor-pointer"
              aria-label="Search catalog"
            >
              {searchOpen ? <X className="h-[18px] w-[18px]" strokeWidth={1.5} /> : <Search className="h-[18px] w-[18px]" strokeWidth={1.5} />}
            </button>
            <button
              type="button"
              onClick={openDrawer}
              className="relative flex items-center gap-2 p-2 text-[#252525] hover:text-[#172B22] transition-colors cursor-pointer"
              aria-label={`Shopping bag with ${itemCount} items`}
            >
              <ShoppingBag className="h-[18px] w-[18px]" strokeWidth={1.5} />
              <span className="hidden sm:inline text-[11px] uppercase tracking-[0.16em]">
                Bag ({itemCount})
              </span>
              {itemCount > 0 && (
                <span className="sm:hidden absolute top-0.5 right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#172B22] text-[#EDE6D8] text-[9px] font-semibold flex items-center justify-center">
                  {itemCount > 9 ? "9+" : itemCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Search Overlay Bar */}
        <div
          className={`overflow-hidden transition-all duration-300 border-t ${
            searchOpen
              ? "max-h-24 opacity-100 border-[#252525]/12"
              : "max-h-0 opacity-0 border-transparent"
          }`}
        >
          <form
            onSubmit={handleSearchSubmit}
            className="max-w-[900px] mx-auto px-4 sm:px-8 py-4 flex items-center gap-3"
          >
            <Search className="h-4 w-4 text-[#5f5a52] shrink-0" strokeWidth={1.5} />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search coats, cashmere, dresses, SKU..."
              className="flex-1 bg-transparent border-b border-[#252525]/25 focus:border-[#172B22] py-2 text-sm text-[#252525] placeholder:text-[#5f5a52]/70 focus:outline-none"
            />
            <button
              type="submit"
              className="px-5 py-2 bg-[#172B22] text-[#EDE6D8] text-[10px] uppercase tracking-[0.18em] hover:bg-[#252525] transition-colors cursor-pointer"
            >
              Search
            </button>
          </form>
        </div>
      </header>

      {/* ── MOBILE DRAWER ── */}
      <div
        className={`fixed inset-0 z-50 bg-[#252525]/45 backdrop-blur-[2px] transition-opacity duration-300 lg:hidden ${
          mobileMenuOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
        onClick={() => setMobileMenuOpen(false)}
      />
      <aside
        className={`fixed top-0 left-0 z-50 h-dvh w-[84vw] max-w-[340px] bg-[#EDE6D8] border-r border-[#252525]/15 flex flex-col transition-transform duration-300 ease-out lg:hidden ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        aria-label="Mobile menu"
      >
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#252525]/12">
          <div>
            <span className="font-serif text-2xl tracking-[0.14em] text-[#252525] block leading-none">
              protagonist
            </span>
            <span className="text-[8px] uppercase tracking-[0.35em] text-[#5f5a52] mt-1 block">
              Atelier
            </span>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="p-2 text-[#252525] cursor-pointer"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" strokeWidth={1.5} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-6 py-6">
          <ul className="divide-y divide-[#252525]/10">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-between py-4 text-xs uppercase tracking-[0.18em] text-[#252525] hover:text-[#172B22]"
                >
                  <span>{link.label}</span>
                  <ChevronRight className="h-4 w-4 text-[#5f5a52]" strokeWidth={1.4} />
                </Link>
              </li>
            ))}
            <li>
              <a
                href="/#brand-story"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-between py-4 text-xs uppercase tracking-[0.18em] text-[#252525] hover:text-[#172B22]"
              >
                <span>Our Story</span>
                <ChevronRight className="h-4 w-4 text-[#5f5a52]" strokeWidth={1.4} />
              </a>
            </li>
            <li>
              <Link
                href="/checkout"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-between py-4 text-xs uppercase tracking-[0.18em] text-[#172B22] font-medium"
              >
                <span>Shopping Bag ({itemCount})</span>
                <ChevronRight className="h-4 w-4" strokeWidth={1.4} />
              </Link>
            </li>
          </ul>
        </nav>

        <div className="p-6 border-t border-[#252525]/12 bg-[#E4DAC7]/50 space-y-3 text-xs text-[#252525]/80">
          <a href={STORE_INFO.phoneHref} className="flex items-center gap-2.5 hover:text-[#172B22]">
            <Phone className="h-3.5 w-3.5" /> {STORE_INFO.phoneDisplay}
          </a>
          <div className="flex items-center gap-3 pt-1">
            <a
              href={STORE_INFO.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-9 h-9 border border-[#252525]/20 flex items-center justify-center hover:bg-[#172B22] hover:text-[#EDE6D8] transition-colors"
              aria-label="Instagram"
            >
              <Instagram className="h-4 w-4" strokeWidth={1.5} />
            </a>
            <a
              href={STORE_INFO.facebookUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-9 h-9 border border-[#252525]/20 flex items-center justify-center hover:bg-[#172B22] hover:text-[#EDE6D8] transition-colors"
              aria-label="Facebook"
            >
              <Facebook className="h-4 w-4" strokeWidth={1.5} />
            </a>
          </div>
        </div>
      </aside>

      {/* ── MAIN ── */}
      <main className="flex-1 w-full">{children}</main>

      {/* ── FOOTER ── */}
      <footer className="bg-[#252525] text-[#EDE6D8] border-t border-[#EDE6D8]/10">
        <div className="max-w-[1380px] mx-auto px-6 sm:px-8 py-16 lg:py-20">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 lg:gap-10 pb-14 border-b border-[#EDE6D8]/12">
            {/* Brand */}
            <div className="lg:col-span-1">
              <div className="mb-5">
                <span className="font-serif text-3xl tracking-[0.14em] block leading-none">
                  protagonist
                </span>
                <span className="text-[9px] uppercase tracking-[0.38em] text-[#EDE6D8]/60 mt-1 block">
                  Atelier
                </span>
              </div>
              <p className="text-sm text-[#EDE6D8]/70 leading-relaxed max-w-xs">
                Architectural silhouettes and enduring natural fabrics, crafted in small runs for quiet modern wardrobes.
              </p>
              <div className="flex items-center gap-3 mt-6">
                <a
                  href={STORE_INFO.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-9 h-9 border border-[#EDE6D8]/20 flex items-center justify-center hover:bg-[#172B22] hover:border-[#172B22] transition-colors"
                  aria-label="Instagram"
                >
                  <Instagram className="h-4 w-4" strokeWidth={1.5} />
                </a>
                <a
                  href={STORE_INFO.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-9 h-9 border border-[#EDE6D8]/20 flex items-center justify-center hover:bg-[#172B22] hover:border-[#172B22] transition-colors"
                  aria-label="Facebook"
                >
                  <Facebook className="h-4 w-4" strokeWidth={1.5} />
                </a>
              </div>
            </div>

            {/* Shop */}
            <div>
              <h3 className="font-sans text-[10px] uppercase tracking-[0.22em] text-[#EDE6D8]/50 font-medium mb-5">
                Collections
              </h3>
              <ul className="space-y-3 text-sm text-[#EDE6D8]/80">
                <li>
                  <Link href="/shop" className="hover:text-[#EDE6D8] transition-colors">
                    Shop All
                  </Link>
                </li>
                <li>
                  <Link href="/shop?new=true" className="hover:text-[#EDE6D8] transition-colors">
                    New Arrivals
                  </Link>
                </li>
                <li>
                  <Link href="/shop?bestseller=true" className="hover:text-[#EDE6D8] transition-colors">
                    Best Sellers
                  </Link>
                </li>
                <li>
                  <Link href="/shop?category=Outerwear" className="hover:text-[#EDE6D8] transition-colors">
                    Outerwear
                  </Link>
                </li>
                <li>
                  <Link href="/shop?category=Knitwear" className="hover:text-[#EDE6D8] transition-colors">
                    Knitwear
                  </Link>
                </li>
              </ul>
            </div>

            {/* Client Care */}
            <div>
              <h3 className="font-sans text-[10px] uppercase tracking-[0.22em] text-[#EDE6D8]/50 font-medium mb-5">
                Client Care
              </h3>
              <ul className="space-y-3 text-sm text-[#EDE6D8]/80">
                <li>Cash on Delivery across Tunisia</li>
                <li>14-Day Size Exchange</li>
                <li>Express 24–72h Dispatch</li>
                <li>
                  <Link href="/checkout" className="hover:text-[#EDE6D8] inline-flex items-center gap-1.5">
                    Your Bag <ArrowRight className="h-3 w-3" />
                  </Link>
                </li>
              </ul>
            </div>

            {/* Contact */}
            <div>
              <h3 className="font-sans text-[10px] uppercase tracking-[0.22em] text-[#EDE6D8]/50 font-medium mb-5">
                Atelier Contact
              </h3>
              <ul className="space-y-3 text-sm text-[#EDE6D8]/80">
                <li>
                  <a href={STORE_INFO.phoneHref} className="inline-flex items-center gap-2.5 hover:text-[#EDE6D8]">
                    <Phone className="h-3.5 w-3.5 text-[#EDE6D8]/50" />
                    {STORE_INFO.phoneDisplay}
                  </a>
                </li>
                <li>
                  <a href={`mailto:${STORE_INFO.email}`} className="inline-flex items-center gap-2.5 hover:text-[#EDE6D8]">
                    <Mail className="h-3.5 w-3.5 text-[#EDE6D8]/50" />
                    {STORE_INFO.email}
                  </a>
                </li>
                <li className="text-[#EDE6D8]/60">{STORE_INFO.city}</li>
                <li className="text-[#EDE6D8]/60 text-xs">Mon – Sat · 09:00 – 19:00</li>
              </ul>
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] uppercase tracking-[0.16em] text-[#EDE6D8]/45">
            <p>© {new Date().getFullYear()} {STORE_INFO.brandName}. All rights reserved.</p>
            <div className="flex items-center gap-6">
              <span>{STORE_INFO.tagline}</span>
              <Link href="/dashboard" className="hover:text-[#EDE6D8] transition-colors">
                Admin
              </Link>
            </div>
          </div>
        </div>
      </footer>

      <CartDrawer />
    </div>
  );
}
