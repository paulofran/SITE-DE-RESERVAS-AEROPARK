
import { createContext, useState, useContext, ReactNode, useEffect } from "react";

interface User {
  id: string;
  email: string;
  name: string;
}

interface AuthContextType {
  user: User | null;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    const storedUser = localStorage.getItem("aeropark_user");
    return storedUser ? JSON.parse(storedUser) : null;
  });

  // Initialize admin credentials if not already present
  useEffect(() => {
    const adminEmail = "admin@aeropark.com";
    const adminCredentialsKey = `aeropark_credentials_${adminEmail}`;
    
    if (!localStorage.getItem(adminCredentialsKey)) {
      const adminCredentials = {
        id: "admin-1",
        password: "admin1601",
        name: "Administrador"
      };
      
      localStorage.setItem(adminCredentialsKey, JSON.stringify(adminCredentials));
    }
  }, []);

  const login = async (email: string, password: string) => {
    try {
      // In a real app, this would call an API to validate credentials
      // For this demo, we'll check against localStorage
      const storedCredentials = localStorage.getItem(`aeropark_credentials_${email}`);
      
      if (!storedCredentials) {
        return false;
      }
      
      const parsedCredentials = JSON.parse(storedCredentials);
      if (parsedCredentials.password !== password) {
        return false;
      }
      
      const userData = {
        id: parsedCredentials.id,
        email: email,
        name: parsedCredentials.name
      };
      
      setUser(userData);
      localStorage.setItem("aeropark_user", JSON.stringify(userData));
      localStorage.setItem("userEmail", email);
      return true;
    } catch (error) {
      console.error("Login error:", error);
      return false;
    }
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem("aeropark_user");
    localStorage.removeItem("userEmail");
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, isAuthenticated: !!user }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
