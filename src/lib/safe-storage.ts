/**
 * localStorage/sessionStorage access that never throws — storage can be
 * unavailable or restricted (sandboxed iframes, locked-down browsers, some
 * privacy modes) and a throw here would abort module evaluation before React
 * even mounts. Every call degrades to a no-op/null instead.
 */
function pick(kind: "local" | "session"): Storage | null {
  try {
    return kind === "local" ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}

export const safeStorage = {
  get(kind: "local" | "session", key: string): string | null {
    try {
      return pick(kind)?.getItem(key) ?? null;
    } catch {
      return null;
    }
  },
  set(kind: "local" | "session", key: string, value: string): void {
    try {
      pick(kind)?.setItem(key, value);
    } catch {
      // ignore — quota exceeded, disabled storage, etc.
    }
  },
  remove(kind: "local" | "session", key: string): void {
    try {
      pick(kind)?.removeItem(key);
    } catch {
      // ignore
    }
  },
};
