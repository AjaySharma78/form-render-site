import { FormRender } from "schema-form-engine";
import { htmlComponents } from "schema-form-engine/adapters/html";
import type { FormValues, ResolverMap } from "schema-form-engine";
import { useState } from "react";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { postgresSchema } from "@/data/schema";

/**
 * The SAME schema as the shadcn Playground, rendered through the built-in,
 * dependency-free `html` adapter — no shadcn, no UI library, no slots. The only
 * styling is plain CSS targeting the `fr-*` class hooks (see styles/docs.css).
 * Same JSON in, same form out — just a different look.
 */
const resolvers: ResolverMap = {
  checkConnectionName: async (value, signal) => {
    await new Promise((r) => setTimeout(r, 300));
    if (signal.aborted) return null;
    return String(value).toLowerCase() === "taken" ? "That name is already in use." : null;
  },
};

// File objects don't JSON-serialize (they show as {}); summarize them for display.
const showFiles = (_key: string, value: unknown) => {
  if (typeof File !== "undefined" && value instanceof File) {
    return { name: value.name, size: value.size, type: value.type };
  }
  return value;
};

export function HtmlPlayground() {
  const [submitted, setSubmitted] = useState<FormValues | null>(null);

  return (
    <div className="rounded-xl border bg-card p-6 shadow-sm">
      {/* `.fr-demo` scopes the plain-CSS styling of the fr-* hooks */}
      <div className="fr-demo">
        <FormRender
          schema={postgresSchema}
          components={htmlComponents}
          resolvers={resolvers}
          onSubmit={(values) => setSubmitted(values)}
          onAction={(action) => action === "test" && window.alert("Test connection clicked")}
        />
      </div>
      {submitted && (
        <ScrollArea className="mt-6 max-h-80 rounded-lg bg-muted">
          <pre className="p-4 text-xs">{JSON.stringify(submitted, showFiles, 2)}</pre>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      )}
    </div>
  );
}
