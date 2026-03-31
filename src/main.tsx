import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'
import initializeApp from './scripts/initializeApp';

// Renderiza imediatamente — sem bloquear no init
createRoot(document.getElementById("root")!).render(<App />);

// Init roda em background sem bloquear o FCP
initializeApp().catch(error => {
  console.error('Erro ao inicializar aplicativo:', error);
});
