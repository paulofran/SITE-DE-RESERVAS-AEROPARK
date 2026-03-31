import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useNavigate } from "react-router-dom";
import ReservationForm from "@/components/ReservationForm";
import BlockedPeriodsModal from "@/components/BlockedPeriodsModal";
import { Lock, LogIn, MessageCircleMore, PlaneTakeoff } from "lucide-react";

const Index = () => {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [showBlockedPeriodsModal, setShowBlockedPeriodsModal] = useState(false);

  const isAdmin = isAuthenticated && localStorage.getItem("userEmail") === "admin@aeropark.com";

  const handleWhatsAppClick = () => {
    window.open('https://api.whatsapp.com/send/?phone=5531993520969&text&type=phone_number&app_absent=0', '_blank');
  };

  return (
    <div className="min-h-screen" style={{ backgroundColor: 'var(--bg-page)' }}>
      {/* Navbar */}
      <nav
        className="sticky top-0 z-50 border-b"
        style={{
          backgroundColor: 'var(--bg-card)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          borderColor: 'var(--border-default)',
          boxShadow: '0 1px 0 var(--border-default)',
        }}
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="flex justify-between h-16 items-center">
            {/* Logo */}
            <div className="flex items-center gap-3">
              <div
                className="flex items-center justify-center w-9 h-9 rounded-xl"
                style={{ background: 'linear-gradient(135deg, #EC692F 0%, #ff8c5a 100%)' }}
              >
                <PlaneTakeoff className="h-5 w-5 text-white" strokeWidth={2} />
              </div>
              <div className="flex flex-col leading-none">
                <span
                  className="text-base font-bold tracking-tight"
                  style={{ color: 'var(--text-primary)' }}
                >
                  AeroPark
                </span>
                <span className="text-xs" style={{ color: 'var(--text-muted)' }}>Confins</span>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-2 sm:gap-3 items-center">
              <button
                onClick={handleWhatsAppClick}
                className="flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 hover:scale-105 active:scale-95"
                style={{
                  backgroundColor: 'rgba(37,211,102,0.12)',
                  color: '#1a9e4d',
                  border: '1px solid rgba(37,211,102,0.25)',
                }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'rgba(37,211,102,0.2)'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'rgba(37,211,102,0.12)'; }}
              >
                <MessageCircleMore className="h-4 w-4" />
                <span className="hidden sm:inline">WhatsApp</span>
              </button>

              {isAdmin && (
                <button
                  onClick={() => navigate("/admin")}
                  className="flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 hover:scale-105 active:scale-95"
                  style={{
                    backgroundColor: 'var(--accent-bg)',
                    color: 'var(--accent)',
                    border: '1px solid var(--accent-border)',
                  }}
                >
                  <Lock className="h-4 w-4" />
                  <span className="hidden sm:inline">Admin</span>
                </button>
              )}

              {!isAuthenticated && (
                <button
                  onClick={() => navigate("/login")}
                  className="flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 hover:scale-105 active:scale-95"
                  style={{
                    backgroundColor: 'var(--bg-muted)',
                    color: 'var(--text-secondary)',
                    border: '1px solid var(--border-default)',
                  }}
                  onMouseEnter={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-hover)'; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-muted)'; }}
                >
                  <LogIn className="h-4 w-4" />
                  <span>Login</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Main content */}
      <main className="container mx-auto px-4 py-6 pb-16 max-w-5xl">
        <ReservationForm />
      </main>

      {/* Footer */}
      <footer
        className="border-t py-6 px-4"
        style={{ borderColor: 'var(--border-default)' }}
      >
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-3">
          <div className="flex items-center gap-2">
            <div
              className="flex items-center justify-center w-7 h-7 rounded-lg"
              style={{ background: 'linear-gradient(135deg, #EC692F 0%, #ff8c5a 100%)' }}
            >
              <PlaneTakeoff className="h-4 w-4 text-white" strokeWidth={2} />
            </div>
            <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
              AeroPark Confins
            </span>
          </div>
          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            © 2025 AeroPark Confins. Todos os direitos reservados.
          </p>
        </div>
      </footer>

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
