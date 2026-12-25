import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { KeyRound, Loader2 } from "lucide-react";
import { customFetch } from "@workspace/api-client-react";
import { AdminLayout } from "@/components/admin-layout";
import { useToast } from "@/hooks/use-toast";
import { STORE_INFO } from "@/lib/fashion";

export default function SettingsPage() {
  const { toast } = useToast();
  const [formData, setFormData] = useState({
    oldPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const mutation = useMutation({
    mutationFn: (payload: { oldPassword: string; newPassword: string }) =>
      customFetch("/api/auth/change-password", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      toast({
        title: "Password updated",
        description: "Your administrator password has been changed.",
      });
      setFormData({ oldPassword: "", newPassword: "", confirmPassword: "" });
    },
    onError: (err: any) => {
      toast({
        title: "Update failed",
        description: err?.data?.error || err?.message || "Unable to update password.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.newPassword.length < 8) {
      toast({
        title: "Password too short",
        description: "New password must be at least 8 characters.",
        variant: "destructive",
      });
      return;
    }
    if (formData.newPassword !== formData.confirmPassword) {
      toast({
        title: "Passwords do not match",
        description: "Please re-enter matching new passwords.",
        variant: "destructive",
      });
      return;
    }
    mutation.mutate({
      oldPassword: formData.oldPassword,
      newPassword: formData.newPassword,
    });
  };

  const inputCls =
    "w-full h-11 px-4 bg-[#EDE6D8] border border-[#252525]/22 text-sm focus:outline-none focus:border-[#172B22]";

  return (
    <AdminLayout>
      <div className="mb-8 border-b border-[#252525]/12 pb-6">
        <p className="text-[10px] uppercase tracking-[0.24em] text-[#172B22] font-medium mb-1">
          Security & House Info
        </p>
        <h1 className="font-serif text-4xl text-[#252525]">Settings</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-[#F4EFE5] border border-[#252525]/12 p-6 sm:p-8">
          <div className="flex items-center gap-2.5 mb-2">
            <KeyRound className="h-4 w-4 text-[#172B22]" strokeWidth={1.6} />
            <h2 className="font-serif text-2xl text-[#252525]">Change Admin Password</h2>
          </div>
          <p className="text-xs text-[#5f5a52] mb-6">
            Use at least 8 characters. Keep your administrator credentials private.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="oldPassword" className="block text-[10px] uppercase tracking-[0.18em] text-[#5f5a52] mb-1.5">
                Current Password
              </label>
              <input
                id="oldPassword"
                type="password"
                required
                value={formData.oldPassword}
                onChange={(e) => setFormData({ ...formData, oldPassword: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label htmlFor="newPassword" className="block text-[10px] uppercase tracking-[0.18em] text-[#5f5a52] mb-1.5">
                New Password
              </label>
              <input
                id="newPassword"
                type="password"
                required
                minLength={8}
                value={formData.newPassword}
                onChange={(e) => setFormData({ ...formData, newPassword: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label htmlFor="confirmPassword" className="block text-[10px] uppercase tracking-[0.18em] text-[#5f5a52] mb-1.5">
                Confirm New Password
              </label>
              <input
                id="confirmPassword"
                type="password"
                required
                minLength={8}
                value={formData.confirmPassword}
                onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                className={inputCls}
              />
            </div>
            <button
              type="submit"
              disabled={mutation.isPending}
              className="h-11 px-8 bg-[#172B22] text-[#EDE6D8] hover:bg-[#252525] text-[11px] uppercase tracking-[0.2em] inline-flex items-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              {mutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Update Password
            </button>
          </form>
        </div>

        <div className="lg:col-span-5 bg-[#F4EFE5] border border-[#252525]/12 p-6 sm:p-8 space-y-4">
          <h2 className="font-serif text-2xl text-[#252525]">Brand Profile</h2>
          <dl className="space-y-3 text-sm divide-y divide-[#252525]/10">
            <div className="pt-2">
              <dt className="text-[10px] uppercase tracking-[0.16em] text-[#5f5a52]">Brand Name</dt>
              <dd className="font-medium mt-0.5">{STORE_INFO.brandName}</dd>
            </div>
            <div className="pt-3">
              <dt className="text-[10px] uppercase tracking-[0.16em] text-[#5f5a52]">Support Phone</dt>
              <dd className="font-medium mt-0.5">{STORE_INFO.phoneDisplay}</dd>
            </div>
            <div className="pt-3">
              <dt className="text-[10px] uppercase tracking-[0.16em] text-[#5f5a52]">Concierge Email</dt>
              <dd className="font-medium mt-0.5">{STORE_INFO.email}</dd>
            </div>
            <div className="pt-3">
              <dt className="text-[10px] uppercase tracking-[0.16em] text-[#5f5a52]">Palette Tokens</dt>
              <dd className="flex items-center gap-2.5 mt-2">
                <span className="inline-flex items-center gap-1.5 text-xs">
                  <span className="w-4 h-4 rounded-full bg-[#EDE6D8] border border-[#252525]/25" /> #EDE6D8
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs">
                  <span className="w-4 h-4 rounded-full bg-[#252525]" /> #252525
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs">
                  <span className="w-4 h-4 rounded-full bg-[#172B22]" /> #172B22
                </span>
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </AdminLayout>
  );
}
