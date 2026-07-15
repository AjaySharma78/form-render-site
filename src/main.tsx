import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Docs } from "@/pages/Docs";
import { ThemeProvider } from "@/components/theme-provider";
import { VersionProvider } from "@/components/version-provider";
import "@/styles/app.css";
import "@/styles/docs.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider defaultTheme="light" storageKey="vite-ui-theme">
      <VersionProvider>
        <Docs />
      </VersionProvider>
    </ThemeProvider>
  </StrictMode>,
);
