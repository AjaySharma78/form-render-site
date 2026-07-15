import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type DocsVersion = "v1" | "v2";

/** Display metadata per selectable engine version. */
export const VERSION_META: Record<DocsVersion, { label: string; npm: string; badge: string }> = {
  v2: { label: "v2 (latest)", npm: "schema-form-engine@2", badge: "v2.0.0-rc" },
  v1: { label: "v1 (0.1.x)", npm: "schema-form-engine@0.1.3", badge: "v0.1.3" },
};

const VersionContext = createContext<{
  version: DocsVersion;
  setVersion: (v: DocsVersion) => void;
} | null>(null);

const STORAGE_KEY = "docs-engine-version";

export function VersionProvider({ children }: { children: ReactNode }) {
  const [version, setVersionState] = useState<DocsVersion>(() => {
    if (typeof window === "undefined") return "v2";
    const url = new URLSearchParams(window.location.search).get("v");
    if (url === "v1" || url === "v2") return url;
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved === "v1" ? "v1" : "v2";
  });

  const setVersion = (v: DocsVersion) => {
    setVersionState(v);
    window.localStorage.setItem(STORAGE_KEY, v);
    // keep the choice shareable
    const params = new URLSearchParams(window.location.search);
    params.set("v", v);
    window.history.replaceState(null, "", `?${params}${window.location.hash}`);
  };

  // let CSS / analytics hooks see the active version
  useEffect(() => {
    document.documentElement.setAttribute("data-engine-version", version);
  }, [version]);

  return (
    <VersionContext.Provider value={{ version, setVersion }}>{children}</VersionContext.Provider>
  );
}

export function useDocsVersion() {
  const ctx = useContext(VersionContext);
  if (!ctx) throw new Error("useDocsVersion must be used inside <VersionProvider>");
  return ctx;
}
