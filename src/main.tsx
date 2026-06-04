import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Docs } from "@/pages/Docs";
import { ThemeProvider } from "@/components/theme-provider";
import "@/styles/app.css";
import "@/styles/docs.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider defaultTheme="light" storageKey="vite-ui-theme">
      <Docs />
    </ThemeProvider>
  </StrictMode>,
);
