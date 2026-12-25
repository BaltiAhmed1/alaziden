import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Plus,
  Edit2,
  Trash2,
  Search,
  Loader2,
  X,
  ImagePlus,
  Eye,
  EyeOff,
} from "lucide-react";
import { customFetch } from "@workspace/api-client-react";
import type { Category, Product, ProductListResponse, ProductVariant } from "@workspace/api-zod";
import { AdminLayout } from "@/components/admin-layout";
import { useToast } from "@/hooks/use-toast";
import { formatPrice } from "@/lib/utils";
import { STANDARD_SIZES, PRESET_COLORS, getColorHex, optimizeImageUrl } from "@/lib/fashion";

type FormState = {
  name: string;
  description: string;
  category: string;
  collection: string;
  sku: string;
  price: string;
  originalPrice: string;
  stock: string;
  sizes: string[];
  colors: string[];
  variants: ProductVariant[];
  details: { label: string; value: string }[];
  isNew: boolean;
  isBestseller: boolean;
  isFeatured: boolean;
  published: boolean;
  existingImages: string[];
  imageFiles: File[];
};

function emptyForm(defaultCategory = "Outerwear"): FormState {
  return {
    name: "",
    description: "",
    category: defaultCategory,
    collection: "",
    sku: "",
    price: "",
    originalPrice: "",
    stock: "0",
    sizes: ["S", "M", "L"],
    colors: ["Charcoal"],
    variants: [
      { size: "S", color: "Charcoal", stock: 3 },
      { size: "M", color: "Charcoal", stock: 4 },
      { size: "L", color: "Charcoal", stock: 3 },
    ],
    details: [],
    isNew: true,
    isBestseller: false,
    isFeatured: false,
    published: true,
    existingImages: [],
    imageFiles: [],
  };
}

export default function ProductsManagement() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [searchTerm, setSearchTerm] = useState("");
  const [catFilter, setCatFilter] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [customColor, setCustomColor] = useState("");
  const [imageUrlInput, setImageUrlInput] = useState("");

  const { data: productsRes, isLoading } = useQuery({
    queryKey: ["admin-products"],
    queryFn: () =>
      customFetch<ProductListResponse | Product[]>("/api/products?limit=100&includeUnpublished=true"),
  });
  const products = useMemo<Product[]>(
    () => (Array.isArray(productsRes) ? productsRes : productsRes?.data || []),
    [productsRes]
  );

  const { data: categories = [] } = useQuery({
    queryKey: ["public-categories"],
    queryFn: () => customFetch<Category[]>("/api/categories"),
  });

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return products.filter((p) => {
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.sku || "").toLowerCase().includes(q) ||
        (p.collection || "").toLowerCase().includes(q);
      const matchCat = catFilter === "all" || p.category === catFilter;
      return matchSearch && matchCat;
    });
  }, [products, searchTerm, catFilter]);

  const saveMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number | null; data: FormData }) => {
      const url = id ? `/api/products/${id}` : "/api/products";
      const method = id ? "PUT" : "POST";
      return customFetch<Product>(url, { method, body: data });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-products"] });
      queryClient.invalidateQueries({ queryKey: ["home-products"] });
      queryClient.invalidateQueries({ queryKey: ["shop-products"] });
      toast({ title: editing ? "Product updated" : "Product created" });
      setDialogOpen(false);
      setEditing(null);
    },
    onError: (err: any) => {
      toast({
        title: "Save failed",
        description: err?.data?.error || err?.message || "Please verify your inputs.",
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) =>
      customFetch(`/api/products/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-products"] });
      toast({ title: "Product deleted" });
    },
    onError: (err: any) => {
      toast({
        title: "Cannot delete",
        description: err?.data?.error || "Product may be referenced by orders. Unpublish it instead.",
        variant: "destructive",
      });
    },
  });

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm(categories[0]?.name || "Outerwear"));
    setCustomColor("");
    setImageUrlInput("");
    setDialogOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setForm({
      name: p.name,
      description: p.description || "",
      category: p.category || categories[0]?.name || "Outerwear",
      collection: p.collection || "",
      sku: p.sku || "",
      price: String(p.price),
      originalPrice: p.originalPrice ? String(p.originalPrice) : "",
      stock: String(p.stock),
      sizes: Array.isArray(p.sizes) ? [...p.sizes] : [],
      colors: Array.isArray(p.colors) ? [...p.colors] : [],
      variants: Array.isArray(p.variants) ? p.variants.map((v) => ({ ...v })) : [],
      details: Array.isArray(p.details)
        ? p.details.map((d) => ({ label: d.label || "", value: d.value || "" }))
        : [],
      isNew: Boolean(p.isNew),
      isBestseller: Boolean(p.isBestseller),
      isFeatured: Boolean(p.isFeatured),
      published: p.published !== false,
      existingImages: Array.isArray(p.images) ? [...p.images] : [],
      imageFiles: [],
    });
    setCustomColor("");
    setImageUrlInput("");
    setDialogOpen(true);
  };

  const syncVariants = (nextSizes: string[], nextColors: string[], current: ProductVariant[]): ProductVariant[] => {
    const map = new Map(current.map((v) => [`${v.size}__${v.color}`, v.stock]));
    const sizes = nextSizes.length > 0 ? nextSizes : [""];
    const colors = nextColors.length > 0 ? nextColors : [""];
    const out: ProductVariant[] = [];
    for (const s of sizes) {
      for (const c of colors) {
        if (!s && !c) continue;
        out.push({ size: s, color: c, stock: map.get(`${s}__${c}`) ?? 0 });
      }
    }
    return out;
  };

  const toggleSize = (size: string) => {
    const nextSizes = form.sizes.includes(size)
      ? form.sizes.filter((s) => s !== size)
      : [...form.sizes, size];
    setForm((prev) => ({
      ...prev,
      sizes: nextSizes,
      variants: syncVariants(nextSizes, prev.colors, prev.variants),
    }));
  };

  const toggleColor = (color: string) => {
    const exists = form.colors.some((c) => c.toLowerCase() === color.toLowerCase());
    const nextColors = exists
      ? form.colors.filter((c) => c.toLowerCase() !== color.toLowerCase())
      : [...form.colors, color];
    setForm((prev) => ({
      ...prev,
      colors: nextColors,
      variants: syncVariants(prev.sizes, nextColors, prev.variants),
    }));
  };

  const addCustomColor = () => {
    const trimmed = customColor.trim();
    if (!trimmed) return;
    if (!form.colors.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
      const nextColors = [...form.colors, trimmed];
      setForm((prev) => ({
        ...prev,
        colors: nextColors,
        variants: syncVariants(prev.sizes, nextColors, prev.variants),
      }));
    }
    setCustomColor("");
  };

  const addImageUrl = () => {
    const u = imageUrlInput.trim();
    if (!u || (!u.startsWith("http://") && !u.startsWith("https://") && !u.startsWith("/"))) return;
    if (form.existingImages.length + form.imageFiles.length >= 8) {
      toast({ title: "Maximum 8 images", variant: "destructive" });
      return;
    }
    setForm((prev) => ({ ...prev, existingImages: [...prev.existingImages, u] }));
    setImageUrlInput("");
  };

  const totalVariantStock = form.variants.length > 0
    ? form.variants.reduce((sum, v) => sum + (Number(v.stock) || 0), 0)
    : Number(form.stock) || 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const fd = new FormData();
    fd.append("name", form.name.trim());
    fd.append("description", form.description.trim());
    fd.append("category", form.category);
    fd.append("collection", form.collection.trim());
    fd.append("sku", form.sku.trim());
    fd.append("price", String(Number(form.price) || 0));
    fd.append("originalPrice", form.originalPrice ? String(Number(form.originalPrice)) : "");
    fd.append("stock", String(totalVariantStock));
    fd.append("sizes", JSON.stringify(form.sizes));
    fd.append("colors", JSON.stringify(form.colors));
    fd.append("variants", JSON.stringify(form.variants));
    fd.append("details", JSON.stringify(form.details.filter((d) => d.label.trim() && d.value.trim())));
    fd.append("isNew", String(form.isNew));
    fd.append("isBestseller", String(form.isBestseller));
    fd.append("isFeatured", String(form.isFeatured));
    fd.append("published", String(form.published));
    fd.append("retainedImages", JSON.stringify(form.existingImages));
    for (const file of form.imageFiles) {
      fd.append("images", file);
    }
    saveMutation.mutate({ id: editing?.id ?? null, data: fd });
  };

  const inputCls =
    "w-full h-10 px-3 bg-[#EDE6D8] border border-[#252525]/22 text-sm text-[#252525] focus:outline-none focus:border-[#172B22]";

  return (
    <AdminLayout>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 border-b border-[#252525]/12 pb-6">
        <div>
          <p className="text-[10px] uppercase tracking-[0.24em] text-[#172B22] font-medium mb-1">
            Catalog & Inventory
          </p>
          <h1 className="font-serif text-4xl text-[#252525]">Products</h1>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 bg-[#172B22] text-[#EDE6D8] px-6 py-3 text-[11px] uppercase tracking-[0.18em] hover:bg-[#252525] transition-colors cursor-pointer"
        >
          <Plus className="h-4 w-4" /> Add Product
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-[#5f5a52] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by name, SKU, or collection…"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full h-11 pl-10 pr-4 bg-[#F4EFE5] border border-[#252525]/20 text-sm focus:outline-none focus:border-[#172B22]"
          />
        </div>
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="h-11 px-4 bg-[#F4EFE5] border border-[#252525]/20 text-xs uppercase tracking-[0.12em] focus:outline-none focus:border-[#172B22] sm:w-52"
        >
          <option value="all">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.name}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* Product Table (Desktop) & Cards (Mobile) */}
      {isLoading ? (
        <div className="py-20 text-center text-sm text-[#5f5a52]">
          <Loader2 className="h-6 w-6 animate-spin mx-auto mb-2 text-[#172B22]" />
          Loading catalog…
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-20 text-center bg-[#F4EFE5] border border-[#252525]/12">
          <p className="font-serif text-2xl text-[#252525] mb-2">No products found</p>
          <p className="text-sm text-[#5f5a52]">Add your first garment or adjust your search.</p>
        </div>
      ) : (
        <>
          <div className="hidden md:block bg-[#F4EFE5] border border-[#252525]/12 overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#252525]/15 bg-[#E2D9C8]/50 text-[10px] uppercase tracking-[0.16em] text-[#5f5a52]">
                  <th className="py-3.5 px-4 font-medium">Piece</th>
                  <th className="py-3.5 px-4 font-medium">Category</th>
                  <th className="py-3.5 px-4 font-medium">Sizes / Colors</th>
                  <th className="py-3.5 px-4 font-medium">Price</th>
                  <th className="py-3.5 px-4 font-medium">Stock</th>
                  <th className="py-3.5 px-4 font-medium">Status</th>
                  <th className="py-3.5 px-4 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#252525]/10">
                {filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-[#EDE6D8]/60 transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={optimizeImageUrl(p.images?.[0], 140)}
                          alt=""
                          className="w-12 h-15 object-cover object-top bg-[#E2D9C8] shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="font-medium text-[#252525] truncate max-w-[240px]">{p.name}</p>
                          <div className="flex items-center gap-2 mt-0.5 text-[10px] uppercase tracking-[0.12em] text-[#5f5a52]">
                            {p.sku && <span>{p.sku}</span>}
                            {p.isNew && <span className="text-[#172B22] font-medium">· New</span>}
                            {p.isBestseller && <span className="text-[#252525] font-medium">· Best</span>}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs">{p.category}</td>
                    <td className="py-3 px-4">
                      <p className="text-xs text-[#252525]/80">
                        {(p.sizes || []).join(", ") || "—"}
                      </p>
                      <div className="flex items-center gap-1 mt-1">
                        {(p.colors || []).slice(0, 5).map((c) => (
                          <span
                            key={c}
                            title={c}
                            className="w-3 h-3 rounded-full border border-[#252525]/25"
                            style={{ backgroundColor: getColorHex(c) }}
                          />
                        ))}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-medium">{formatPrice(p.price)}</span>
                      {p.originalPrice && p.originalPrice > p.price && (
                        <span className="block text-[11px] text-[#5f5a52] line-through">
                          {formatPrice(p.originalPrice)}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-block px-2 py-0.5 text-[11px] font-medium border ${
                          p.stock === 0
                            ? "bg-[#8a2c24]/10 text-[#8a2c24] border-[#8a2c24]/30"
                            : p.stock <= 5
                              ? "bg-[#ede6d8] text-[#6a4c1b] border-[#b59356]/40"
                              : "bg-[#172B22]/10 text-[#172B22] border-[#172B22]/25"
                        }`}
                      >
                        {p.stock} units
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      {p.published !== false ? (
                        <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.14em] text-[#172B22]">
                          <Eye className="h-3 w-3" /> Published
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.14em] text-[#5f5a52]">
                          <EyeOff className="h-3 w-3" /> Draft
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEdit(p)}
                        className="p-2 text-[#252525] hover:text-[#172B22] cursor-pointer"
                        aria-label="Edit product"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Delete "${p.name}"?`)) {
                            deleteMutation.mutate(p.id);
                          }
                        }}
                        className="p-2 text-[#5f5a52] hover:text-[#8a2c24] cursor-pointer"
                        aria-label="Delete product"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="grid grid-cols-1 gap-4 md:hidden">
            {filtered.map((p) => (
              <div key={p.id} className="bg-[#F4EFE5] border border-[#252525]/12 p-4 flex gap-4">
                <img
                  src={optimizeImageUrl(p.images?.[0], 200)}
                  alt=""
                  className="w-20 h-26 object-cover object-top bg-[#E2D9C8] shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="font-serif text-xl text-[#252525] truncate">{p.name}</p>
                  <p className="text-[11px] uppercase tracking-[0.14em] text-[#5f5a52]">
                    {p.category} · {p.stock} in stock
                  </p>
                  <p className="text-sm font-medium mt-1.5">{formatPrice(p.price)}</p>
                  <div className="flex items-center gap-3 mt-3">
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      className="text-[10px] uppercase tracking-[0.16em] text-[#172B22] border border-[#172B22]/40 px-3 py-1.5 cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`Delete "${p.name}"?`)) {
                          deleteMutation.mutate(p.id);
                        }
                      }}
                      className="text-[10px] uppercase tracking-[0.16em] text-[#8a2c24] cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Create / Edit Modal */}
      {dialogOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#252525]/60 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-6"
          onClick={() => setDialogOpen(false)}
        >
          <div
            className="w-full max-w-4xl max-h-[92vh] bg-[#EDE6D8] border border-[#252525]/25 flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#252525]/15 bg-[#F4EFE5]">
              <div>
                <p className="text-[10px] uppercase tracking-[0.2em] text-[#172B22]">
                  {editing ? "Update Garment" : "New Garment"}
                </p>
                <h2 className="font-serif text-3xl text-[#252525]">
                  {editing ? editing.name : "Add Product"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDialogOpen(false)}
                className="p-2 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* General */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-[10px] uppercase tracking-[0.18em] text-[#5f5a52] mb-1.5">
                    Product Name *
                  </label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Valence Double-Breasted Wool Coat"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.18em] text-[#5f5a52] mb-1.5">
                    Category *
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className={inputCls}
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.18em] text-[#5f5a52] mb-1.5">
                    Collection / Brand
                  </label>
                  <input
                    value={form.collection}
                    onChange={(e) => setForm({ ...form, collection: e.target.value })}
                    placeholder="e.g. Autumn / Winter Atelier"
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-[0.18em] text-[#5f5a52] mb-1.5">
                    SKU
                  </label>
                  <input
                    value={form.sku}
                    onChange={(e) => setForm({ ...form, sku: e.target.value })}
                    placeholder="e.g. BB-OUT-001"
                    className={inputCls}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] uppercase tracking-[0.18em] text-[#5f5a52] mb-1.5">
                      Price (DT) *
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      required
                      value={form.price}
                      onChange={(e) => setForm({ ...form, price: e.target.value })}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase tracking-[0.18em] text-[#5f5a52] mb-1.5">
                      Original Price
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={form.originalPrice}
                      onChange={(e) => setForm({ ...form, originalPrice: e.target.value })}
                      placeholder="Optional"
                      className={inputCls}
                    />
                  </div>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[10px] uppercase tracking-[0.18em] text-[#5f5a52] mb-1.5">
                    Description
                  </label>
                  <textarea
                    rows={3}
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    className="w-full p-3 bg-[#EDE6D8] border border-[#252525]/22 text-sm focus:outline-none focus:border-[#172B22]"
                  />
                </div>
              </div>

              {/* Visibility & Labels */}
              <div className="p-4 bg-[#F4EFE5] border border-[#252525]/12 flex flex-wrap gap-6">
                {[
                  { key: "published", label: "Published" },
                  { key: "isNew", label: "New Arrival" },
                  { key: "isBestseller", label: "Bestseller" },
                  { key: "isFeatured", label: "Featured" },
                ].map((flag) => (
                  <label key={flag.key} className="inline-flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form[flag.key as keyof FormState] as boolean}
                      onChange={(e) => setForm({ ...form, [flag.key]: e.target.checked })}
                      className="accent-[#172B22] h-4 w-4"
                    />
                    <span className="uppercase tracking-[0.14em]">{flag.label}</span>
                  </label>
                ))}
              </div>

              {/* Sizes */}
              <div>
                <label className="block text-[10px] uppercase tracking-[0.18em] text-[#5f5a52] mb-2">
                  Available Sizes
                </label>
                <div className="flex flex-wrap gap-2">
                  {STANDARD_SIZES.map((size) => {
                    const active = form.sizes.includes(size);
                    return (
                      <button
                        key={size}
                        type="button"
                        onClick={() => toggleSize(size)}
                        className={`px-3.5 py-2 text-xs border transition-colors cursor-pointer ${
                          active
                            ? "bg-[#172B22] text-[#EDE6D8] border-[#172B22]"
                            : "bg-[#F4EFE5] border-[#252525]/22 text-[#252525]"
                        }`}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Colors */}
              <div>
                <label className="block text-[10px] uppercase tracking-[0.18em] text-[#5f5a52] mb-2">
                  Available Colors
                </label>
                <div className="flex flex-wrap gap-2 mb-3">
                  {Array.from(new Set([...PRESET_COLORS, ...form.colors])).map((color) => {
                    const active = form.colors.some((c) => c.toLowerCase() === color.toLowerCase());
                    return (
                      <button
                        key={color}
                        type="button"
                        onClick={() => toggleColor(color)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border transition-colors cursor-pointer ${
                          active
                            ? "bg-[#172B22] text-[#EDE6D8] border-[#172B22]"
                            : "bg-[#F4EFE5] border-[#252525]/22 text-[#252525]"
                        }`}
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full border border-[#252525]/25"
                          style={{ backgroundColor: getColorHex(color) }}
                        />
                        {color}
                      </button>
                    );
                  })}
                </div>
                <div className="flex gap-2 max-w-xs">
                  <input
                    value={customColor}
                    onChange={(e) => setCustomColor(e.target.value)}
                    placeholder="Add custom color…"
                    className={inputCls}
                  />
                  <button
                    type="button"
                    onClick={addCustomColor}
                    className="px-4 bg-[#252525] text-[#EDE6D8] text-[10px] uppercase tracking-[0.16em] shrink-0 cursor-pointer"
                  >
                    Add
                  </button>
                </div>
              </div>

              {/* Variant Stock Matrix */}
              <div className="bg-[#F4EFE5] border border-[#252525]/12 p-4">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[10px] uppercase tracking-[0.18em] text-[#5f5a52]">
                    Inventory per Variant (Total: <strong className="text-[#172B22]">{totalVariantStock}</strong>)
                  </span>
                </div>
                {form.variants.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 max-h-48 overflow-y-auto pr-1">
                    {form.variants.map((v, idx) => (
                      <div key={`${v.size}-${v.color}`} className="flex items-center justify-between gap-2 bg-[#EDE6D8] border border-[#252525]/15 px-2.5 py-1.5">
                        <span className="text-[11px] truncate" title={`${v.size} / ${v.color}`}>
                          {v.size} · {v.color}
                        </span>
                        <input
                          type="number"
                          min="0"
                          value={v.stock}
                          onChange={(e) => {
                            const val = Math.max(0, parseInt(e.target.value, 10) || 0);
                            setForm((prev) => ({
                              ...prev,
                              variants: prev.variants.map((item, i) =>
                                i === idx ? { ...item, stock: val } : item
                              ),
                            }));
                          }}
                          className="w-14 h-7 px-1.5 bg-[#F4EFE5] border border-[#252525]/25 text-xs text-center"
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <input
                    type="number"
                    min="0"
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: e.target.value })}
                    className={`${inputCls} max-w-[160px]`}
                  />
                )}
              </div>

              {/* Images */}
              <div>
                <label className="block text-[10px] uppercase tracking-[0.18em] text-[#5f5a52] mb-2">
                  Product Photography (Up to 8)
                </label>
                <div className="flex flex-wrap gap-3 mb-3">
                  {form.existingImages.map((img, idx) => (
                    <div key={`${img}-${idx}`} className="relative w-20 h-26 bg-[#E2D9C8] border border-[#252525]/15">
                      <img src={optimizeImageUrl(img, 200)} alt="" className="w-full h-full object-cover object-top" />
                      <button
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            existingImages: prev.existingImages.filter((_, i) => i !== idx),
                          }))
                        }
                        className="absolute -top-2 -right-2 w-5 h-5 bg-[#8a2c24] text-[#EDE6D8] flex items-center justify-center cursor-pointer"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                  {form.imageFiles.map((file, idx) => (
                    <div key={`file-${idx}`} className="relative w-20 h-26 bg-[#E2D9C8] border border-[#172B22]">
                      <img
                        src={URL.createObjectURL(file)}
                        alt=""
                        className="w-full h-full object-cover object-top opacity-85"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            imageFiles: prev.imageFiles.filter((_, i) => i !== idx),
                          }))
                        }
                        className="absolute -top-2 -right-2 w-5 h-5 bg-[#8a2c24] text-[#EDE6D8] flex items-center justify-center cursor-pointer"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                  <label className="w-20 h-26 border border-dashed border-[#252525]/35 bg-[#F4EFE5] flex flex-col items-center justify-center gap-1 cursor-pointer hover:border-[#172B22] text-[#5f5a52]">
                    <ImagePlus className="h-5 w-5" />
                    <span className="text-[9px] uppercase tracking-[0.12em]">Upload</span>
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      hidden
                      onChange={(e) => {
                        const selected = Array.from(e.target.files || []);
                        setForm((prev) => ({
                          ...prev,
                          imageFiles: [...prev.imageFiles, ...selected].slice(
                            0,
                            Math.max(0, 8 - prev.existingImages.length)
                          ),
                        }));
                      }}
                    />
                  </label>
                </div>
                <div className="flex gap-2 max-w-md">
                  <input
                    value={imageUrlInput}
                    onChange={(e) => setImageUrlInput(e.target.value)}
                    placeholder="Or paste image URL (https://...)"
                    className={inputCls}
                  />
                  <button
                    type="button"
                    onClick={addImageUrl}
                    className="px-4 border border-[#252525]/30 text-[10px] uppercase tracking-[0.16em] shrink-0 cursor-pointer"
                  >
                    Add URL
                  </button>
                </div>
              </div>

              {/* Composition / Details */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-[10px] uppercase tracking-[0.18em] text-[#5f5a52]">
                    Composition & Care Details
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({ ...prev, details: [...prev.details, { label: "", value: "" }] }))
                    }
                    className="text-[10px] uppercase tracking-[0.14em] text-[#172B22] underline cursor-pointer"
                  >
                    + Add Row
                  </button>
                </div>
                <div className="space-y-2">
                  {form.details.map((d, idx) => (
                    <div key={idx} className="flex gap-2">
                      <input
                        placeholder="e.g. Fabric"
                        value={d.label}
                        onChange={(e) => {
                          const next = [...form.details];
                          next[idx].label = e.target.value;
                          setForm({ ...form, details: next });
                        }}
                        className={inputCls}
                      />
                      <input
                        placeholder="e.g. 100% Virgin Wool"
                        value={d.value}
                        onChange={(e) => {
                          const next = [...form.details];
                          next[idx].value = e.target.value;
                          setForm({ ...form, details: next });
                        }}
                        className={inputCls}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            details: prev.details.filter((_, i) => i !== idx),
                          }))
                        }
                        className="px-2 text-[#8a2c24] cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-[#252525]/15 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setDialogOpen(false)}
                  className="px-6 h-11 border border-[#252525]/25 text-[11px] uppercase tracking-[0.18em] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saveMutation.isPending}
                  className="px-8 h-11 bg-[#172B22] text-[#EDE6D8] hover:bg-[#252525] text-[11px] uppercase tracking-[0.18em] inline-flex items-center gap-2 disabled:opacity-60 cursor-pointer"
                >
                  {saveMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                  {editing ? "Save Changes" : "Create Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
