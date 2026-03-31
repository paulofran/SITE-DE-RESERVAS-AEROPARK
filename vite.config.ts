
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

export default defineConfig(({ mode }) => ({
  base: "./",
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [
    react(),
    mode === 'development' && componentTagger(),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
    sourcemap: false,
    // Aumenta o limite de warning para chunks (padrão 500kb)
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks: (id) => {
          // Vendor: React core
          if (id.includes('node_modules/react/') || id.includes('node_modules/react-dom/')) {
            return 'vendor-react';
          }
          // Vendor: Router
          if (id.includes('node_modules/react-router') || id.includes('node_modules/@remix-run')) {
            return 'vendor-router';
          }
          // Vendor: Supabase
          if (id.includes('node_modules/@supabase/')) {
            return 'vendor-supabase';
          }
          // Vendor: Radix UI components
          if (id.includes('node_modules/@radix-ui/')) {
            return 'vendor-radix';
          }
          // Vendor: Date utilities
          if (id.includes('node_modules/date-fns/')) {
            return 'vendor-datefns';
          }
          // Vendor: Query / state
          if (id.includes('node_modules/@tanstack/')) {
            return 'vendor-query';
          }
          // Vendor: QR code (usado só no modal de confirmação)
          if (id.includes('node_modules/qrcode')) {
            return 'vendor-qrcode';
          }
          // Vendor: Email (usado só na confirmação)
          if (id.includes('node_modules/@emailjs/')) {
            return 'vendor-email';
          }
          // Vendor: Charts (admin only)
          if (id.includes('node_modules/recharts') || id.includes('node_modules/d3-')) {
            return 'vendor-charts';
          }
          // Restante de node_modules em chunk separado
          if (id.includes('node_modules/')) {
            return 'vendor-misc';
          }
        },
      },
    },
  },
}));
