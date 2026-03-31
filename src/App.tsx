import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/context/AuthContext";
import { lazy, Suspense } from "react";
import Index from "./pages/Index";

// Rotas não-críticas carregadas sob demanda
const Login              = lazy(() => import("./pages/Login"));
const AdminManagement    = lazy(() => import("./pages/AdminManagement"));
const AdminBlockedPeriods = lazy(() => import("./components/AdminBlockedPeriods"));
const NotFound           = lazy(() => import("./pages/NotFound"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 min — evita refetch desnecessário
      retry: 1,
    },
  },
});

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Suspense fallback={null}>
            <Routes>
              <Route path="/"                      element={<Index />} />
              <Route path="/login"                 element={<Login />} />
              <Route path="/admin"                 element={<AdminManagement />} />
              <Route path="/admin/blocked-periods" element={<AdminBlockedPeriods />} />
              <Route path="*"                      element={<NotFound />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
