
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { Lock, ArrowLeft } from "lucide-react";

const Login = () => {
  const { login, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      const isAdmin = localStorage.getItem("userEmail") === "admin@aeropark.com";
      if (isAdmin) {
        navigate("/admin");
      } else {
        // If not admin, logout and stay on login page
        logout();
      }
    }
  }, [isAuthenticated, navigate, logout]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email || !password) {
      toast.error("Por favor, preencha todos os campos");
      return;
    }
    
    // Only allow admin@aeropark.com to login
    if (email !== "admin@aeropark.com") {
      toast.error("Acesso permitido apenas para administradores");
      return;
    }
    
    // Check for specific admin password
    if (password !== "admin1601") {
      toast.error("Senha incorreta");
      return;
    }
    
    setIsLoading(true);
    
    try {
      const success = await login(email, password);
      
      if (success) {
        toast.success("Login de administrador realizado com sucesso!");
        navigate("/admin");
      } else {
        toast.error("Credenciais incorretas");
      }
    } catch (error) {
      toast.error("Erro ao fazer login");
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-aeropark-secondary flex flex-col">
      <div className="p-4">
        <Button 
          variant="ghost" 
          className="flex items-center gap-1 text-aeropark-text-light hover:text-aeropark-text transition-colors"
          onClick={() => navigate("/")}
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Voltar</span>
        </Button>
      </div>
      
      <div className="flex-1 flex items-center justify-center px-4">
        <div className="w-full max-w-md">
          <div className="bg-white p-6 sm:p-8 rounded-lg shadow-lg border border-aeropark-border">
            <div className="mb-6 text-center">
              <div className="flex justify-center mb-4">
                <div className="bg-aeropark-primary p-3 rounded-full">
                  <Lock className="h-6 w-6 text-white" />
                </div>
              </div>
              <h1 className="text-2xl font-bold text-aeropark-primary">Área do Administrador</h1>
              <p className="text-aeropark-text-light">Acesso restrito</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@aeropark.com"
                  className="mt-1"
                />
              </div>
              <div>
                <Label htmlFor="password">Senha</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Digite sua senha"
                  className="mt-1"
                />
              </div>
              <Button
                type="submit"
                className="w-full bg-aeropark-primary hover:bg-aeropark-primary/90"
                disabled={isLoading}
              >
                {isLoading ? "Entrando..." : "Entrar"}
              </Button>
            </form>
            
            <div className="mt-4 text-center">
              <p className="text-sm text-aeropark-text-light">
                Esta área é exclusiva para administradores do sistema.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
