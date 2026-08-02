import { Component, StrictMode, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { Docs } from "@/pages/Docs";
import { PlaygroundPage } from "@/pages/PlaygroundPage";
import { ThemeProvider } from "@/components/theme-provider";
import { VersionProvider } from "@/components/version-provider";
import "@/styles/app.css";
import "@/styles/docs.css";

/**
 * Last-resort crash net for the whole app. Deliberately styled with inline
 * styles rather than Tailwind classes — this is the one place that must
 * render something even if everything else (theming, component tree) broke.
 */
class RootErrorBoundary extends Component<{ children: ReactNode }, { error: string | null }> {
  state = { error: null as string | null };
  static getDerivedStateFromError(e: unknown) {
    return { error: e instanceof Error ? e.message : String(e) };
  }
  render() {
    if (this.state.error) {
      return (
        <div style={{ maxWidth: 480, margin: "4rem auto", padding: "1.5rem", fontFamily: "system-ui, sans-serif" }}>
          <h1 style={{ fontSize: "1.25rem", fontWeight: 600, marginBottom: "0.5rem" }}>Something went wrong</h1>
          <p style={{ color: "#71717a", marginBottom: "1rem", fontSize: "0.875rem" }}>{this.state.error}</p>
          <button
            onClick={() => window.location.reload()}
            style={{ padding: "0.5rem 1rem", borderRadius: 6, border: "1px solid #d4d4d8", background: "#fff", cursor: "pointer" }}
          >
            Reload
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

// Two-page micro-router: "/" = docs, "/playground" = the full-page builder.
// Legacy share links (/?play=… from when the playground lived inside the docs)
// are forwarded to the dedicated page so old URLs keep working.
const path = window.location.pathname.replace(/\/+$/, "") || "/";
if (path !== "/playground" && new URLSearchParams(window.location.search).has("play")) {
  window.history.replaceState(null, "", `/playground${window.location.search}`);
}
const page = window.location.pathname.startsWith("/playground") ? (
  <PlaygroundPage />
) : (
  <Docs />
);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RootErrorBoundary>
      <ThemeProvider defaultTheme="light" storageKey="vite-ui-theme">
        <VersionProvider>{page}</VersionProvider>
      </ThemeProvider>
    </RootErrorBoundary>
  </StrictMode>,
);
