import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useMutation } from "@tanstack/react-query";
import { Loader2, ArrowLeft } from "lucide-react";
import { customFetch } from "@workspace/api-client-react";
import type { LoginResponse } from "@workspace/api-zod";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";

export default function AdminLogin() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const { login } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const loginMutation = useMutation({
    mutationFn: (payload: { username: string; password: string }) =>
      customFetch<LoginResponse>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: (data) => {
      login(data.token, data.admin);
      toast({ title: "Welcome back", description: "Signed in to Protagonist Console." });
      setLocation("/dashboard");
    },
    onError: (err: any) => {
      toast({
        title: "Sign in failed",
        description: err?.data?.error || "Invalid username or password.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loginMutation.mutate({ username: username.trim(), password });
  };

  return (
    <div className="min-h-screen bg-[#EDE6D8] text-[#252525] grid grid-cols-1 lg:grid-cols-2">
      {/* Left editorial panel */}
      <div className="hidden lg:block relative bg-[#172B22] overflow-hidden">
        <img
          src="/images/brand-atelier.jpg"
          alt="Protagonist Wardrobe"
          className="absolute inset-0 w-full h-full object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#172B22] via-[#172B22]/40 to-transparent" />
        <div className="relative z-10 h-full p-14 flex flex-col justify-between text-[#EDE6D8]">
          <div>
            <span className="font-serif text-3xl tracking-[0.16em] block leading-none">Protagonist</span>
            <span className="text-[9px] uppercase tracking-[0.38em] text-[#EDE6D8]/70 mt-1 block">
              Wardrobe Console
            </span>
          </div>
          <div className="max-w-md">
            <h2 className="font-serif text-4xl leading-snug mb-3">
              Manage collections, inventory, and client orders with quiet precision.
            </h2>
            <p className="text-sm text-[#EDE6D8]/75">
              Authorized staff access only. All administrative actions are protected by token authentication.
            </p>
          </div>
        </div>
      </div>

      {/* Right login form */}
      <div className="flex flex-col justify-center items-center p-6 sm:p-12">
        <div className="w-full max-w-md">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.18em] text-[#5f5a52] hover:text-[#172B22] mb-10"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Storefront
          </Link>

          <p className="text-[10px] uppercase tracking-[0.24em] text-[#172B22] font-medium mb-2">
            Administrator Access
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl text-[#252525] mb-2">Sign In</h1>
          <p className="text-sm text-[#5f5a52] mb-8">
            Enter your credentials to open the Protagonist Wardrobe dashboard.
          </p>

          <form onSubmit={handleSubmit} className="space-y-5 bg-[#F4EFE5] border border-[#252525]/15 p-7 sm:p-8">
            <div>
              <label htmlFor="username" className="block text-[10px] uppercase tracking-[0.18em] text-[#5f5a52] mb-2">
                Username
              </label>
              <input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                autoComplete="username"
                className="w-full h-12 px-4 bg-[#EDE6D8] border border-[#252525]/22 text-sm focus:outline-none focus:border-[#172B22]"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-[10px] uppercase tracking-[0.18em] text-[#5f5a52] mb-2">
                Password
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
                className="w-full h-12 px-4 bg-[#EDE6D8] border border-[#252525]/22 text-sm focus:outline-none focus:border-[#172B22]"
              />
            </div>

            <button
              type="submit"
              disabled={loginMutation.isPending}
              className="w-full h-12 bg-[#172B22] text-[#EDE6D8] hover:bg-[#252525] transition-colors text-[11px] uppercase tracking-[0.22em] font-medium inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              {loginMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Sign In
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
