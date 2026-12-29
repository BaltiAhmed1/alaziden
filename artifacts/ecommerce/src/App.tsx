import { useEffect } from "react";
import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/lib/auth";
import { CartProvider } from "@/lib/cart";
import { setAuthTokenGetter, setBaseUrl } from "@workspace/api-client-react";
import NotFound from "@/pages/not-found";
import { RequireAuth } from "@/components/require-auth";

const apiOrigin = import.meta.env.VITE_API_URL || import.meta.env.VITE_API_ORIGIN;
if (typeof apiOrigin === "string" && apiOrigin.trim() !== "") {
  setBaseUrl(apiOrigin.trim().replace(/\/+$/, ""));
}

setAuthTokenGetter(() => localStorage.getItem("admin_token"));

import Home from "@/pages/public/home";
import Shop from "@/pages/public/shop";
import ProductDetail from "@/pages/public/product";
import Checkout from "@/pages/public/checkout";
import OrderConfirmation from "@/pages/public/order-confirmation";

import AdminLogin from "@/pages/admin/login";
import Dashboard from "@/pages/admin/dashboard";
import OrdersManagement from "@/pages/admin/orders";
import ProductsManagement from "@/pages/admin/products";
import Invoice from "@/pages/admin/invoice";
import CategoriesManagement from "@/pages/admin/categories";
import SettingsPage from "@/pages/admin/settings";

function ScrollToTop() {
  const [location] = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [location]);
  return null;
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

function Router() {
  return (
    <Switch>
      {/* Public Storefront */}
      <Route path="/" component={Home} />
      <Route path="/shop" component={Shop} />
      <Route path="/products/:id" component={ProductDetail} />
      <Route path="/checkout" component={Checkout} />
      <Route path="/checkout/:productId" component={Checkout} />
      <Route path="/order-confirmation/:orderId" component={OrderConfirmation} />

      {/* Admin Dashboard */}
      <Route path="/dashboard/login" component={AdminLogin} />
      <Route path="/dashboard">{() => <RequireAuth><Dashboard /></RequireAuth>}</Route>
      <Route path="/dashboard/orders">{() => <RequireAuth><OrdersManagement /></RequireAuth>}</Route>
      <Route path="/dashboard/orders/:id/invoice">{() => <RequireAuth><Invoice /></RequireAuth>}</Route>
      <Route path="/dashboard/products">{() => <RequireAuth><ProductsManagement /></RequireAuth>}</Route>
      <Route path="/dashboard/categories">{() => <RequireAuth><CategoriesManagement /></RequireAuth>}</Route>
      <Route path="/dashboard/settings">{() => <RequireAuth><SettingsPage /></RequireAuth>}</Route>

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <CartProvider>
            <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
              <ScrollToTop />
              <Router />
            </WouterRouter>
          </CartProvider>
          <Toaster />
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
