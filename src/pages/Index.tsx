import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useNavigate } from "react-router-dom";
import ReservationForm from "@/components/ReservationForm";
import BlockedPeriodsModal from "@/components/BlockedPeriodsModal";
import { Button } from "@/components/ui/button";
import { Lock, LogIn, MessageCircleMore } from "lucide-react";

const Index = () => {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [showBlockedPeriodsModal, setShowBlockedPeriodsModal] = useState(false);
  
  const isAdmin = isAuthenticated && localStorage.getItem("userEmail") === "admin@aeropark.com";
  
  const handleWhatsAppClick = () => {
    window.open('https://api.whatsapp.com/send/?phone=5531993520969&text&type=phone_number&app_absent=0', '_blank');
  };  

  return (
    <div className="min-h-screen bg-aeropark-secondary">
      <nav className="bg-white border-b border-aeropark-border shadow-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex-shrink-0"></div>
            
            <div className="flex gap-2 sm:gap-4">
              <Button 
                className="gap-1 sm:gap-2 px-2 sm:px-4 text-xs sm:text-sm bg-green-500 hover:bg-green-600 text-white"
                onClick={handleWhatsAppClick}
              >
                <MessageCircleMore className="h-3 w-3 sm:h-4 sm:w-4" />
                <span>WhatsApp</span>
              </Button>
              
              {isAdmin && (
                <Button 
                  variant="outline" 
                  className="gap-1 sm:gap-2 px-2 sm:px-4 text-xs sm:text-sm"
                  onClick={() => navigate("/admin")}
                >
                  <Lock className="h-3 w-3 sm:h-4 sm:w-4" />
                  <span className="hidden sm:inline">Área Admin</span>
                  <span className="inline sm:hidden">Admin</span>
                </Button>
              )}
              
              {!isAuthenticated && (
                <Button 
                  variant="outline" 
                  className="gap-1 sm:gap-2 px-2 sm:px-4 text-xs sm:text-sm"
                  onClick={() => navigate("/login")}
                >
                  <LogIn className="h-3 w-3 sm:h-4 sm:w-4" />
                  <span>Login</span>
                </Button>
              )}
            </div>
          </div>
        </div>
      </nav>
      <main className="container mx-auto px-4 py-4 sm:py-6 max-w-4xl">
        <ReservationForm />
      </main>
      
      {isAdmin && showBlockedPeriodsModal && (
        <BlockedPeriodsModal 
          isOpen={showBlockedPeriodsModal} 
          onClose={() => setShowBlockedPeriodsModal(false)} 
        />
      )}
    </div>
  );
};

export default Index;
