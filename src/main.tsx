import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { HelmetProvider } from "react-helmet-async";
import { Toaster } from "sonner";
import { AuthProvider } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";
import { ThemeProvider } from "@/providers/ThemeProvider";
import { IntegrationProvider } from "@/providers/IntegrationProvider";
import { PwaProvider } from "@/context/PwaContext";
import { ErrorBoundary } from "@/components/common/ErrorBoundary";
import App from "./App";
import "./index.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ErrorBoundary>
      <HelmetProvider>
        <QueryClientProvider client={queryClient}>
          <ThemeProvider>
            <IntegrationProvider>
              <PwaProvider>
                <AuthProvider>
                  <CartProvider>
                    <App />
                    <Toaster position="top-right" richColors closeButton />
                  </CartProvider>
                </AuthProvider>
              </PwaProvider>
            </IntegrationProvider>
          </ThemeProvider>
        </QueryClientProvider>
      </HelmetProvider>
    </ErrorBoundary>
  </StrictMode>
);
