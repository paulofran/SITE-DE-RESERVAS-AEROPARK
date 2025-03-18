import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'
import initializeApp from './scripts/initializeApp';

// Inicializa o aplicativo com dados padrão antes de renderizar
initializeApp().then(() => {
  console.log('Aplicativo inicializado, renderizando interface...');
  createRoot(document.getElementById("root")!).render(<App />);
}).catch(error => {
  console.error('Erro ao inicializar aplicativo:', error);
  // Renderiza mesmo com erro para garantir que a interface seja exibida
  createRoot(document.getElementById("root")!).render(<App />);
});
