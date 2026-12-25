import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Edit2, Trash2, Loader2, X, ImagePlus } from "lucide-react";
import { customFetch } from "@workspace/api-client-react";
import type { Category } from "@workspace/api-zod";
import { AdminLayout } from "@/components/admin-layout";
import { useToast } from "@/hooks/use-toast";
import { optimizeImageUrl } from "@/lib/fashion";

export default function CategoriesManagement() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);

  const { data: categories = [], isLoading } = useQuery({
    queryKey: ["admin-categories"],
    queryFn: () => customFetch<Category[]>("/api/categories"),
  });

  const saveMutation = useMutation({
    mutationFn: ({ id, data }: { id: number | null; data: FormData }) =>
      customFetch<Category>(id ? `/api/categories/${id}` : "/api/categories", {
        method: id ? "PUT" : "POST",
        body: data,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-categories"] });
      queryClient.invalidateQueries({ queryKey: ["public-categories"] });
      toast({ title: editing ? "Category updated" : "Category created" });
      close();
    },
    onError: (err: any) => {
      toast({
        title: "Save failed",
        description: err?.data?.error || "Please try again.",
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => customFetch(`/api/categories/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-categories"] });
      queryClient.invalidateQueries({ queryKey: ["public-categories"] });
      toast({ title: "Category deleted" });
    },
    onError: (err: any) => {
      toast({
        title: "Cannot delete",
        description: err?.data?.error || "This category is assigned to existing products.",
        variant: "destructive",
      });
    },
  });

  const openAdd = () => {
    setEditing(null);
    setName("");
    setDescription("");
    setImageFile(null);
    setDialogOpen(true);
  };

  const openEdit = (cat: Category) => {
    setEditing(cat);
    setName(cat.name);
    setDescription(cat.description || "");
    setImageFile(null);
    setDialogOpen(true);
  };

  const close = () => {
    setDialogOpen(false);
    setEditing(null);
    setName("");
    setDescription("");
    setImageFile(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const fd = new FormData();
    fd.append("name", name.trim());
    if (description.trim()) fd.append("description", description.trim());
    if (imageFile) fd.append("image", imageFile);
    saveMutation.mutate({ id: editing?.id ?? null, data: fd });
  };

  return (
    <AdminLayout>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 border-b border-[#252525]/12 pb-6">
        <div>
          <p className="text-[10px] uppercase tracking-[0.24em] text-[#172B22] font-medium mb-1">
            Wardrobe Structure
          </p>
          <h1 className="font-serif text-4xl text-[#252525]">Categories</h1>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center justify-center gap-2 bg-[#172B22] text-[#EDE6D8] px-6 py-3 text-[11px] uppercase tracking-[0.18em] hover:bg-[#252525] transition-colors cursor-pointer"
        >
          <Plus className="h-4 w-4" /> Add Category
        </button>
      </div>

      {isLoading ? (
        <div className="py-20 text-center">
          <Loader2 className="h-6 w-6 animate-spin mx-auto text-[#172B22]" />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {categories.map((cat) => (
            <div key={cat.id} className="bg-[#F4EFE5] border border-[#252525]/12 overflow-hidden flex flex-col">
              <div className="aspect-[16/10] bg-[#E2D9C8] overflow-hidden">
                {cat.imageUrl ? (
                  <img
                    src={optimizeImageUrl(cat.imageUrl, 600)}
                    alt={cat.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-[10px] uppercase tracking-[0.18em] text-[#5f5a52]">
                    No Image
                  </div>
                )}
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <h3 className="font-serif text-2xl text-[#252525]">{cat.name}</h3>
                  <p className="text-xs text-[#5f5a52] mt-1 line-clamp-2">
                    {cat.description || "No description provided."}
                  </p>
                </div>
                <div className="flex items-center gap-3 pt-3 border-t border-[#252525]/10">
                  <button
                    type="button"
                    onClick={() => openEdit(cat)}
                    className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.16em] text-[#172B22] hover:underline cursor-pointer"
                  >
                    <Edit2 className="h-3.5 w-3.5" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`Delete category "${cat.name}"?`)) {
                        deleteMutation.mutate(cat.id);
                      }
                    }}
                    className="ml-auto inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.16em] text-[#8a2c24] hover:underline cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {dialogOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#252525]/60 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={close}
        >
          <div
            className="w-full max-w-md bg-[#EDE6D8] border border-[#252525]/25"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#252525]/15 bg-[#F4EFE5]">
              <h2 className="font-serif text-3xl text-[#252525]">
                {editing ? "Edit Category" : "New Category"}
              </h2>
              <button type="button" onClick={close} className="p-1.5 cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              <div>
                <label className="block text-[10px] uppercase tracking-[0.18em] text-[#5f5a52] mb-1.5">
                  Name *
                </label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Outerwear"
                  className="w-full h-11 px-3 bg-[#F4EFE5] border border-[#252525]/22 text-sm focus:outline-none focus:border-[#172B22]"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-[0.18em] text-[#5f5a52] mb-1.5">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full p-3 bg-[#F4EFE5] border border-[#252525]/22 text-sm focus:outline-none focus:border-[#172B22]"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-[0.18em] text-[#5f5a52] mb-2">
                  Cover Image
                </label>
                <div className="flex items-center gap-4">
                  {(imageFile || editing?.imageUrl) && (
                    <img
                      src={imageFile ? URL.createObjectURL(imageFile) : editing!.imageUrl!}
                      alt=""
                      className="w-18 h-14 object-cover bg-[#E2D9C8] border border-[#252525]/15"
                    />
                  )}
                  <label className="inline-flex items-center gap-2 px-4 py-2.5 border border-dashed border-[#252525]/35 bg-[#F4EFE5] text-xs cursor-pointer hover:border-[#172B22]">
                    <ImagePlus className="h-4 w-4" /> Choose Image
                    <input
                      type="file"
                      accept="image/*"
                      hidden
                      onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                    />
                  </label>
                </div>
              </div>
              <button
                type="submit"
                disabled={saveMutation.isPending}
                className="w-full h-11 bg-[#172B22] text-[#EDE6D8] hover:bg-[#252525] text-[11px] uppercase tracking-[0.2em] inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                {saveMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                {editing ? "Save Category" : "Create Category"}
              </button>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
