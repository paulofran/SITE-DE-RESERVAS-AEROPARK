import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { LogOut, CalendarRange, DollarSign, CalendarClock, Wifi } from "lucide-react";
import BlockedPeriodsModal from "@/components/BlockedPeriodsModal";
import PriceAdjustmentPanel from "@/components/PriceAdjustmentPanel";
import { fetchPrices } from "@/utils/parkingCalculator";
import { supabase } from "@/integrations/supabase/client";
import { DatabaseConnectionTest } from "@/components/DatabaseConnectionTest";
import DatabaseStatusPanel from "@/components/DatabaseStatusPanel";
import { diagnoseConnectivity } from "@/utils/connectivityTest";



const AdminManagement = () => {
  const { isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [showBlockedPeriodsModal, setShowBlockedPeriodsModal] = useState(false);
  const [showPriceAdjustment, setShowPriceAdjustment] = useState(false);
  
  const isAdmin = isAuthenticated && localStorage.getItem("userEmail") === "admin@aeropark.com";

  useEffect(() => {
    if (!isAuthenticated || !isAdmin) {
      navigate("/login");
    }
    
    const channel = supabase
      .channel('pricing-updates')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'parking_prices'
        },
        () => {
          fetchPrices();
        }
      )
      .subscribe();
    
    fetchPrices();
    
    return () => {
      supabase.removeChannel(channel);
    };
  }, [isAuthenticated, isAdmin, navigate]);

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const handleConnectivityTest = async () => {
    console.log('🔍 Iniciando diagnóstico de conectividade...');
    await diagnoseConnectivity();
  };





  if (!isAuthenticated || !isAdmin) {
    return null;
  }

  return (
    <div className="container mx-auto p-4">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Painel de Administração</h1>
        <Button variant="outline" onClick={handleLogout}>
          <LogOut className="mr-2 h-4 w-4" />
          Sair
        </Button>
      </div>

      <DatabaseConnectionTest />
      
      <DatabaseStatusPanel className="mt-8" />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-8">
        <Button
          className="p-8 text-lg"
          onClick={() => setShowBlockedPeriodsModal(true)}
        >
          <CalendarRange className="mr-2 h-6 w-6" />
          Gerenciar Períodos Bloqueados
        </Button>

        <Button
          className="p-8 text-lg"
          onClick={() => setShowPriceAdjustment(true)}
        >
          <DollarSign className="mr-2 h-6 w-6" />
          Ajustar Preços
        </Button>
        
        <Button
          className="p-8 text-lg"
          asChild
        >
          <Link to="/admin/blocked-periods">
            <CalendarClock className="mr-2 h-6 w-6" />
            Administração Avançada de Períodos Bloqueados
          </Link>
        </Button>

        <Button
          className="p-8 text-lg"
          onClick={handleConnectivityTest}
          variant="outline"
        >
          <Wifi className="mr-2 h-6 w-6" />
          Testar Conectividade
        </Button>




      </div>

      {showBlockedPeriodsModal && (
        <BlockedPeriodsModal
          isOpen={showBlockedPeriodsModal}
          onClose={() => setShowBlockedPeriodsModal(false)}
        />
      )}

      {showPriceAdjustment && (
        <PriceAdjustmentPanel
          isOpen={showPriceAdjustment}
          onClose={() => setShowPriceAdjustment(false)}
        />
      )}
    </div>
  );
};

export default AdminManagement;
