import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/context/AuthContext";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import Login from "./pages/Login";
import AdminManagement from "./pages/AdminManagement";
import AdminBlockedPeriods from "./components/AdminBlockedPeriods";
import { useEffect } from "react";
import { preloadAllData } from "./utils/preloadData";

const queryClient = new QueryClient();

// Componente para pré-carregar dados
const DataLoader = ({ children }: { children: React.ReactNode }) => {
  useEffect(() => {
    // Pré-carrega os dados quando o componente montar
    preloadAllData().then(success => {
      if (success) {
        console.log('Dados pré-carregados com sucesso');
      } else {
        console.warn('Falha ao pré-carregar alguns dados');
      }
    });
  }, []);

  return <>{children}</>;
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <DataLoader>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/login" element={<Login />} />
              <Route path="/admin" element={<AdminManagement />} />
              <Route path="/admin/blocked-periods" element={<AdminBlockedPeriods />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </DataLoader>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
