import { useMemo, useState, useEffect } from "react";
import { useLocation, useSearch } from "wouter";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { SlidersHorizontal, X, Search, ChevronDown } from "lucide-react";
import { customFetch } from "@workspace/api-client-react";
import type { Category, Product, ProductListResponse } from "@workspace/api-zod";
import { PublicLayout } from "@/components/layout";
import { ProductCard, ProductCardSkeleton } from "@/components/product-card";
import { STANDARD_SIZES, PRESET_COLORS, getColorHex } from "@/lib/fashion";

export default function Shop() {
  const [, setLocation] = useLocation();
  const searchString = useSearch();
  const params = useMemo(() => new URLSearchParams(searchString || ""), [searchString]);

  const activeCategory = params.get("category") || "";
  const activeSize = params.get("size") || "";
  const activeColor = params.get("color") || "";
  const activeSort = params.get("sort") || "newest";
  const activeSearch = params.get("search") || "";
  const activeNew = params.get("new") === "true";
  const activeBestseller = params.get("bestseller") === "true";
  const activeMinPrice = params.get("minPrice") || "";
  const activeMaxPrice = params.get("maxPrice") || "";

  const [localSearch, setLocalSearch] = useState(activeSearch);
  const [minPriceInput, setMinPriceInput] = useState(activeMinPrice);
  const [maxPriceInput, setMaxPriceInput] = useState(activeMaxPrice);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    setLocalSearch(activeSearch);
  }, [activeSearch]);

  useEffect(() => {
    setMinPriceInput(activeMinPrice);
    setMaxPriceInput(activeMaxPrice);
  }, [activeMinPrice, activeMaxPrice]);

  const updateParam = (updates: Record<string, string | null>) => {
    const next = new URLSearchParams(searchString || "");
    for (const [k, v] of Object.entries(updates)) {
      if (v === null || v === "") next.delete(k);
      else next.set(k, v);
    }
    const qs = next.toString();
    setLocation(`/shop${qs ? `?${qs}` : ""}`);
  };

  const clearAllFilters = () => {
    setLocalSearch("");
    setMinPriceInput("");
    setMaxPriceInput("");
    setLocation("/shop");
  };

  const { data: categoriesRaw } = useQuery({
    queryKey: ["public-categories"],
    queryFn: () => customFetch<Category[]>("/api/categories"),
    staleTime: 60_000,
  });
  const categories = useMemo<Category[]>(
    () => (Array.isArray(categoriesRaw) ? categoriesRaw : []),
    [categoriesRaw]
  );

  const apiQuery = useMemo(() => {
    const q = new URLSearchParams();
    q.set("limit", "48");
    if (activeCategory) q.set("category", activeCategory);
    if (activeSize) q.set("size", activeSize);
    if (activeColor) q.set("color", activeColor);
    if (activeSort) q.set("sort", activeSort);
    if (activeSearch) q.set("search", activeSearch);
    if (activeNew) q.set("new", "true");
    if (activeBestseller) q.set("bestseller", "true");
    if (activeMinPrice) q.set("minPrice", activeMinPrice);
    if (activeMaxPrice) q.set("maxPrice", activeMaxPrice);
    return q.toString();
  }, [
    activeCategory,
    activeSize,
    activeColor,
    activeSort,
    activeSearch,
    activeNew,
    activeBestseller,
    activeMinPrice,
    activeMaxPrice,
  ]);

  const { data: productsRes, isLoading, isFetching } = useQuery({
    queryKey: ["shop-products", apiQuery],
    queryFn: () => customFetch<ProductListResponse | Product[]>(`/api/products?${apiQuery}`),
    placeholderData: keepPreviousData,
  });

  const products = useMemo<Product[]>(() => {
    if (Array.isArray(productsRes)) return productsRes;
    if (productsRes && Array.isArray(productsRes.data)) return productsRes.data;
    return [];
  }, [productsRes]);

  const totalCount =
    productsRes && !Array.isArray(productsRes) ? productsRes.total : products.length;

  const hasFilters = Boolean(
    activeCategory ||
      activeSize ||
      activeColor ||
      activeSearch ||
      activeNew ||
      activeBestseller ||
      activeMinPrice ||
      activeMaxPrice
  );

  const pageTitle = activeSearch
    ? `Search: "${activeSearch}"`
    : activeCategory
      ? activeCategory
      : activeNew
        ? "New Arrivals"
        : activeBestseller
          ? "Best Sellers"
          : "All Clothing";

  const handlePriceApply = (e: React.FormEvent) => {
    e.preventDefault();
    updateParam({
      minPrice: minPriceInput.trim() || null,
      maxPrice: maxPriceInput.trim() || null,
    });
  };

  const handleSearchForm = (e: React.FormEvent) => {
    e.preventDefault();
    updateParam({ search: localSearch.trim() || null });
  };

  const FilterPanel = (
    <div className="space-y-8">
      {/* Search inside filter */}
      <form onSubmit={handleSearchForm} className="relative">
        <Search className="h-3.5 w-3.5 text-[#5f5a52] absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={localSearch}
          onChange={(e) => setLocalSearch(e.target.value)}
          placeholder="Search collection…"
          className="w-full h-10 pl-9 pr-3 bg-[#F4EFE5] border border-[#252525]/20 text-xs text-[#252525] placeholder:text-[#5f5a52]/70 focus:outline-none focus:border-[#172B22]"
        />
      </form>

      {/* Categories */}
      <div>
        <h3 className="font-sans text-[10px] uppercase tracking-[0.22em] text-[#5f5a52] font-medium mb-3.5">
          Category
        </h3>
        <ul className="space-y-2 text-sm">
          <li>
            <button
              type="button"
              onClick={() => updateParam({ category: null })}
              className={`w-full text-left py-1 transition-colors cursor-pointer ${
                !activeCategory
                  ? "text-[#172B22] font-medium underline underline-offset-4"
                  : "text-[#252525]/75 hover:text-[#172B22]"
              }`}
            >
              All Pieces
            </button>
          </li>
          {categories.map((cat) => (
            <li key={cat.id}>
              <button
                type="button"
                onClick={() =>
                  updateParam({ category: activeCategory === cat.name ? null : cat.name })
                }
                className={`w-full text-left py-1 transition-colors cursor-pointer ${
                  activeCategory === cat.name
                    ? "text-[#172B22] font-medium underline underline-offset-4"
                    : "text-[#252525]/75 hover:text-[#172B22]"
                }`}
              >
                {cat.name}
              </button>
            </li>
          ))}
        </ul>
      </div>

      {/* Highlights */}
      <div>
        <h3 className="font-sans text-[10px] uppercase tracking-[0.22em] text-[#5f5a52] font-medium mb-3.5">
          Curated
        </h3>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => updateParam({ new: activeNew ? null : "true" })}
            className={`px-3 py-1.5 text-[10px] uppercase tracking-[0.16em] border transition-colors cursor-pointer ${
              activeNew
                ? "bg-[#172B22] text-[#EDE6D8] border-[#172B22]"
                : "border-[#252525]/20 text-[#252525] hover:border-[#172B22]"
            }`}
          >
            New Arrivals
          </button>
          <button
            type="button"
            onClick={() => updateParam({ bestseller: activeBestseller ? null : "true" })}
            className={`px-3 py-1.5 text-[10px] uppercase tracking-[0.16em] border transition-colors cursor-pointer ${
              activeBestseller
                ? "bg-[#172B22] text-[#EDE6D8] border-[#172B22]"
                : "border-[#252525]/20 text-[#252525] hover:border-[#172B22]"
            }`}
          >
            Best Sellers
          </button>
        </div>
      </div>

      {/* Size */}
      <div>
        <h3 className="font-sans text-[10px] uppercase tracking-[0.22em] text-[#5f5a52] font-medium mb-3.5">
          Size
        </h3>
        <div className="grid grid-cols-3 gap-2">
          {STANDARD_SIZES.filter((s) => s !== "One Size").map((size) => (
            <button
              key={size}
              type="button"
              onClick={() => updateParam({ size: activeSize === size ? null : size })}
              className={`h-9 text-xs border transition-colors cursor-pointer ${
                activeSize === size
                  ? "bg-[#172B22] text-[#EDE6D8] border-[#172B22]"
                  : "border-[#252525]/20 bg-[#F4EFE5] text-[#252525] hover:border-[#172B22]"
              }`}
            >
              {size}
            </button>
          ))}
        </div>
      </div>

      {/* Color */}
      <div>
        <h3 className="font-sans text-[10px] uppercase tracking-[0.22em] text-[#5f5a52] font-medium mb-3.5">
          Color
        </h3>
        <div className="flex flex-wrap gap-2">
          {PRESET_COLORS.slice(0, 8).map((color) => {
            const selected = activeColor.toLowerCase() === color.toLowerCase();
            return (
              <button
                key={color}
                type="button"
                onClick={() => updateParam({ color: selected ? null : color })}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] border transition-colors cursor-pointer ${
                  selected
                    ? "bg-[#172B22] text-[#EDE6D8] border-[#172B22]"
                    : "border-[#252525]/18 bg-[#F4EFE5] text-[#252525] hover:border-[#172B22]"
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full border border-[#252525]/25 shrink-0"
                  style={{ backgroundColor: getColorHex(color) }}
                />
                {color}
              </button>
            );
          })}
        </div>
      </div>

      {/* Price */}
      <div>
        <h3 className="font-sans text-[10px] uppercase tracking-[0.22em] text-[#5f5a52] font-medium mb-3.5">
          Price Range (DT)
        </h3>
        <form onSubmit={handlePriceApply} className="space-y-2.5">
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              min="0"
              placeholder="Min"
              value={minPriceInput}
              onChange={(e) => setMinPriceInput(e.target.value)}
              className="h-9 px-2.5 bg-[#F4EFE5] border border-[#252525]/20 text-xs focus:outline-none focus:border-[#172B22]"
            />
            <input
              type="number"
              min="0"
              placeholder="Max"
              value={maxPriceInput}
              onChange={(e) => setMaxPriceInput(e.target.value)}
              className="h-9 px-2.5 bg-[#F4EFE5] border border-[#252525]/20 text-xs focus:outline-none focus:border-[#172B22]"
            />
          </div>
          <button
            type="submit"
            className="w-full h-9 border border-[#172B22] text-[#172B22] text-[10px] uppercase tracking-[0.18em] hover:bg-[#172B22] hover:text-[#EDE6D8] transition-colors cursor-pointer"
          >
            Apply Price
          </button>
        </form>
      </div>

      {hasFilters && (
        <button
          type="button"
          onClick={clearAllFilters}
          className="w-full py-2.5 text-[11px] uppercase tracking-[0.18em] text-[#8a2c24] border border-[#8a2c24]/30 hover:bg-[#8a2c24] hover:text-[#EDE6D8] transition-colors cursor-pointer"
        >
          Clear All Filters
        </button>
      )}
    </div>
  );

  return (
    <PublicLayout>
      <div className="max-w-[1380px] mx-auto px-4 sm:px-8 py-10 lg:py-14">
        {/* Header */}
        <div className="pb-8 border-b border-[#252525]/12 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-[10px] uppercase tracking-[0.24em] text-[#172B22] font-medium mb-2">
              protagonist tun Catalog
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl text-[#252525]">{pageTitle}</h1>
          </div>
          <div className="flex items-center justify-between sm:justify-end gap-3 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className="lg:hidden inline-flex items-center gap-2 border border-[#252525]/25 px-4 h-10 text-[11px] uppercase tracking-[0.16em] bg-[#F4EFE5] cursor-pointer"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" /> Filters
            </button>
            <div className="flex items-center gap-3">
              <span className="text-xs text-[#5f5a52] hidden sm:inline">
                {totalCount} {totalCount === 1 ? "piece" : "pieces"}
              </span>
              <div className="relative">
                <select
                  value={activeSort}
                  onChange={(e) => updateParam({ sort: e.target.value })}
                  aria-label="Sort products"
                  className="appearance-none h-10 pl-3.5 pr-9 bg-[#F4EFE5] border border-[#252525]/25 text-xs uppercase tracking-[0.12em] text-[#252525] leading-normal focus:outline-none focus:border-[#172B22] cursor-pointer"
                >
                  <option value="newest">Newest</option>
                  <option value="popular">Popular</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                </select>
                <ChevronDown className="h-3.5 w-3.5 text-[#252525]/70 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" strokeWidth={1.6} />
              </div>
            </div>
          </div>
        </div>

        {/* Active filter chips */}
        {hasFilters && (
          <div className="pt-4 flex flex-wrap items-center gap-2">
            {activeCategory && (
              <button
                type="button"
                onClick={() => updateParam({ category: null })}
                className="inline-flex items-center gap-1.5 bg-[#172B22] text-[#EDE6D8] px-3 py-1 text-[10px] uppercase tracking-[0.14em] cursor-pointer"
              >
                {activeCategory} <X className="h-3 w-3" />
              </button>
            )}
            {activeSize && (
              <button
                type="button"
                onClick={() => updateParam({ size: null })}
                className="inline-flex items-center gap-1.5 bg-[#172B22] text-[#EDE6D8] px-3 py-1 text-[10px] uppercase tracking-[0.14em] cursor-pointer"
              >
                Size: {activeSize} <X className="h-3 w-3" />
              </button>
            )}
            {activeColor && (
              <button
                type="button"
                onClick={() => updateParam({ color: null })}
                className="inline-flex items-center gap-1.5 bg-[#172B22] text-[#EDE6D8] px-3 py-1 text-[10px] uppercase tracking-[0.14em] cursor-pointer"
              >
                {activeColor} <X className="h-3 w-3" />
              </button>
            )}
            {activeNew && (
              <button
                type="button"
                onClick={() => updateParam({ new: null })}
                className="inline-flex items-center gap-1.5 bg-[#172B22] text-[#EDE6D8] px-3 py-1 text-[10px] uppercase tracking-[0.14em] cursor-pointer"
              >
                New <X className="h-3 w-3" />
              </button>
            )}
            {activeBestseller && (
              <button
                type="button"
                onClick={() => updateParam({ bestseller: null })}
                className="inline-flex items-center gap-1.5 bg-[#172B22] text-[#EDE6D8] px-3 py-1 text-[10px] uppercase tracking-[0.14em] cursor-pointer"
              >
                Bestseller <X className="h-3 w-3" />
              </button>
            )}
            {activeSearch && (
              <button
                type="button"
                onClick={() => updateParam({ search: null })}
                className="inline-flex items-center gap-1.5 bg-[#172B22] text-[#EDE6D8] px-3 py-1 text-[10px] uppercase tracking-[0.14em] cursor-pointer"
              >
                “{activeSearch}” <X className="h-3 w-3" />
              </button>
            )}
            {(activeMinPrice || activeMaxPrice) && (
              <button
                type="button"
                onClick={() => updateParam({ minPrice: null, maxPrice: null })}
                className="inline-flex items-center gap-1.5 bg-[#172B22] text-[#EDE6D8] px-3 py-1 text-[10px] uppercase tracking-[0.14em] cursor-pointer"
              >
                {activeMinPrice || "0"}–{activeMaxPrice || "∞"} DT <X className="h-3 w-3" />
              </button>
            )}
            <button
              type="button"
              onClick={clearAllFilters}
              className="text-[11px] underline underline-offset-4 text-[#5f5a52] hover:text-[#252525] ml-2 cursor-pointer"
            >
              Reset all
            </button>
          </div>
        )}

        {/* Layout */}
        <div className="mt-8 lg:mt-10 flex gap-10 lg:gap-12">
          {/* Desktop Sidebar */}
          <aside className="hidden lg:block w-60 shrink-0">{FilterPanel}</aside>

          {/* Grid */}
          <div className="flex-1 min-w-0">
            <div
              className={`grid grid-cols-2 md:grid-cols-3 gap-x-4 gap-y-10 sm:gap-x-6 transition-opacity ${
                isFetching && !isLoading ? "opacity-60" : "opacity-100"
              }`}
            >
              {isLoading ? (
                Array.from({ length: 6 }).map((_, i) => <ProductCardSkeleton key={i} />)
              ) : products.length === 0 ? (
                <div className="col-span-full py-20 text-center border border-[#252525]/12 bg-[#F4EFE5]">
                  <p className="font-serif text-3xl text-[#252525] mb-2">No pieces found</p>
                  <p className="text-sm text-[#5f5a52] mb-6 max-w-sm mx-auto">
                    Try adjusting your filters or explore our full seasonal collection.
                  </p>
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="px-7 py-3 bg-[#172B22] text-[#EDE6D8] text-[11px] uppercase tracking-[0.2em] hover:bg-[#252525] transition-colors cursor-pointer"
                  >
                    View All Clothing
                  </button>
                </div>
              ) : (
                products.map((product) => <ProductCard key={product.id} product={product} />)
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Filters Slide-over */}
      <div
        className={`fixed inset-0 z-50 bg-[#252525]/50 lg:hidden transition-opacity ${
          mobileFiltersOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
        onClick={() => setMobileFiltersOpen(false)}
      />
      <aside
        className={`fixed top-0 right-0 z-50 h-dvh w-[86vw] max-w-[360px] bg-[#EDE6D8] border-l border-[#252525]/15 flex flex-col lg:hidden transition-transform duration-300 ${
          mobileFiltersOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#252525]/12">
          <h2 className="font-serif text-2xl text-[#252525]">Filters</h2>
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(false)}
            className="p-2 cursor-pointer"
            aria-label="Close filters"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-6">{FilterPanel}</div>
        <div className="p-4 border-t border-[#252525]/12 bg-[#F4EFE5]">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(false)}
            className="w-full h-11 bg-[#172B22] text-[#EDE6D8] text-[11px] uppercase tracking-[0.2em] cursor-pointer"
          >
            Show {totalCount} Pieces
          </button>
        </div>
      </aside>
    </PublicLayout>
  );
}
